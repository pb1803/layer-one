// Layer One independent HTTP/1.1 measurement probe.
// Raw TCP sockets + handwritten response framing, deliberately loopback-only.
// HTTPS remains Chromium/OpenSSL territory, not a home-grown TLS implementation.
#include <algorithm>
#include <chrono>
#include <cerrno>
#include <cctype>
#include <cstring>
#include <iostream>
#include <map>
#include <stdexcept>
#include <string>
#include <vector>
#ifdef _WIN32
#include <winsock2.h>
#include <ws2tcpip.h>
#pragma comment(lib, "ws2_32.lib")
using socket_t=SOCKET;
static constexpr socket_t invalid_socket=INVALID_SOCKET;
#else
#include <arpa/inet.h>
#include <netinet/in.h>
#include <sys/socket.h>
#include <sys/time.h>
#include <unistd.h>
using socket_t=int;
static constexpr socket_t invalid_socket=-1;
#endif

static void close_socket(socket_t s){
#ifdef _WIN32
 closesocket(s);
#else
 close(s);
#endif
}
struct Handle{
 socket_t s=invalid_socket;
 explicit Handle(socket_t value):s(value){}
 ~Handle(){if(s!=invalid_socket)close_socket(s);}
 Handle(const Handle&)=delete;
 Handle& operator=(const Handle&)=delete;
};
static std::string json_escape(const std::string &s){
 std::string out;
 for(unsigned char c:s){
  if(c=='"'||c=='\\'){out+='\\';out+=char(c);}
  else if(c>=32&&c<127)out+=char(c);
  else if(c=='\n')out+="\\n";
  else if(c=='\r')out+="\\r";
  else if(c=='\t')out+="\\t";
  else out+='?';
 }
 return out;
}
static std::string trim(std::string s){
 const auto a=s.find_first_not_of(" \t\r\n"),b=s.find_last_not_of(" \t\r\n");
 return a==std::string::npos?"":s.substr(a,b-a+1);
}
static std::string lower(std::string s){
 std::transform(s.begin(),s.end(),s.begin(),[](unsigned char c){return char(std::tolower(c));});
 return s;
}
struct Target{int port;std::string path;};
static Target target(const std::string &url){
 const std::string prefix="http://127.0.0.1:";
 if(url.compare(0,prefix.size(),prefix)!=0)throw std::runtime_error("Only http://127.0.0.1:<port>/ is supported; HTTPS and remote hosts are intentionally disabled");
 auto pos=prefix.size(),end=pos;
 while(end<url.size()&&url[end]>='0'&&url[end]<='9')end++;
 if(end==pos||end-pos>5)throw std::runtime_error("Missing or invalid port");
 int port=std::stoi(url.substr(pos,end-pos));
 if(port<1||port>65535)throw std::runtime_error("Invalid port");
 if(end<url.size()&&url[end]!='/')throw std::runtime_error("Invalid request path");
 const std::string path=end==url.size()?"/":url.substr(end);
 if(path.size()>2000||path.find('#')!=std::string::npos||path.find('\r')!=std::string::npos||path.find('\n')!=std::string::npos||path.find('\\')!=std::string::npos)throw std::runtime_error("Unsafe request path");
 return {port,path};
}
struct Reply{int status;size_t bytes;double first_byte_ms,total_ms;bool chunked;};
static bool send_all(socket_t sock,const std::string &str){
 size_t offset=0;
 while(offset<str.size()){
  int sent=send(sock,str.data()+offset,int(str.size()-offset),0);
  if(sent<=0)return false;
  offset+=size_t(sent);
 }
 return true;
}
static Reply request(const Target &dest){
 using clock=std::chrono::steady_clock;
 const auto start=clock::now();
 const auto milliseconds=[](const clock::time_point &a,const clock::time_point &b){
  return std::chrono::duration<double,std::milli>(b-a).count();
 };
 socket_t raw=socket(AF_INET,SOCK_STREAM,IPPROTO_TCP);
 if(raw==invalid_socket)throw std::runtime_error("Socket creation failed");
 Handle handle(raw);
#ifdef _WIN32
 DWORD timeout=2500;
 setsockopt(raw,SOL_SOCKET,SO_RCVTIMEO,reinterpret_cast<const char*>(&timeout),sizeof(timeout));
 setsockopt(raw,SOL_SOCKET,SO_SNDTIMEO,reinterpret_cast<const char*>(&timeout),sizeof(timeout));
#else
 timeval timeout{2,500000};
 setsockopt(raw,SOL_SOCKET,SO_RCVTIMEO,&timeout,sizeof(timeout));
 setsockopt(raw,SOL_SOCKET,SO_SNDTIMEO,&timeout,sizeof(timeout));
#endif
 sockaddr_in address{};
 address.sin_family=AF_INET;
 address.sin_port=htons(static_cast<uint16_t>(dest.port));
 address.sin_addr.s_addr=htonl(INADDR_LOOPBACK);
 if(connect(raw,reinterpret_cast<sockaddr*>(&address),sizeof(address))!=0)throw std::runtime_error("Could not connect to local test server");
 const std::string msg="GET "+dest.path+" HTTP/1.1\r\nHost: 127.0.0.1\r\nAccept: */*\r\nUser-Agent: LayerOneNativeProbe/1\r\nConnection: close\r\n\r\n";
 if(!send_all(raw,msg))throw std::runtime_error("Request transmission failed");
 std::string received;received.reserve(4096);
 double first_byte=-1;
 char data[4096];size_t headerEnd=std::string::npos;
 while(headerEnd==std::string::npos){
  const int n=recv(raw,data,sizeof(data),0);
  if(n<=0)throw std::runtime_error("Response headers incomplete or timed out");
  if(first_byte<0)first_byte=milliseconds(start,clock::now());
  received.append(data,n);
  if(received.size()>65536)throw std::runtime_error("Response headers exceed 64 KiB");
  headerEnd=received.find("\r\n\r\n");
 }
 const std::string headers=received.substr(0,headerEnd+2);
 const auto firstLineEnd=headers.find("\r\n");
 if(firstLineEnd==std::string::npos||headers.compare(0,5,"HTTP/")!=0)throw std::runtime_error("Invalid HTTP status line");
 const auto space=headers.find(' ');
 if(space==std::string::npos||space+4>headers.size())throw std::runtime_error("Malformed status line");
 int status=0;
 try{status=std::stoi(headers.substr(space+1,3));}catch(...){throw std::runtime_error("Malformed HTTP status");}
 if(status<100||status>599||!std::all_of(headers.begin()+space+1,headers.begin()+space+4,[](unsigned char c){return std::isdigit(c)!=0;}))throw std::runtime_error("Invalid HTTP status");
 std::map<std::string,std::string> fields;
 size_t i=firstLineEnd+2;
 while(i<headers.size()){
  const auto end=headers.find("\r\n",i);
  if(end==std::string::npos||end==i)break;
  const auto colon=headers.find(':',i);
  if(colon==std::string::npos||colon>=end)throw std::runtime_error("Malformed HTTP header");
  const auto name=lower(trim(headers.substr(i,colon-i)));
  const auto value=trim(headers.substr(colon+1,end-colon-1));
  if(fields.count(name))fields[name]+=","+value;else fields[name]=value;
  i=end+2;
 }
 std::string body=received.substr(headerEnd+4);
 constexpr size_t MAX_BODY=2*1024*1024;
 const bool chunked=lower(fields["transfer-encoding"]).find("chunked")!=std::string::npos;
 size_t bodyBytes=0;
 size_t contentLength=0;
 const bool hasLength=fields.count("content-length")>0;
 if(chunked&&hasLength)throw std::runtime_error("Ambiguous Content-Length plus Transfer-Encoding framing");
 if(hasLength){
  if(fields["content-length"].empty()||!std::all_of(fields["content-length"].begin(),fields["content-length"].end(),[](unsigned char c){return std::isdigit(c)!=0;}))throw std::runtime_error("Invalid Content-Length");
  try{contentLength=std::stoull(fields["content-length"]);}catch(...){throw std::runtime_error("Invalid Content-Length");}
  if(contentLength>MAX_BODY)throw std::runtime_error("Body exceeds 2 MiB safety limit");
 }
 auto more=[&](){
  if(body.size()>MAX_BODY+65536)throw std::runtime_error("Body exceeds safety limit");
  const int n=recv(raw,data,sizeof(data),0);
  if(n<0)throw std::runtime_error("Socket receive failed or timed out");
  if(n==0)return false;
  body.append(data,n);return true;
 };
 if(chunked){
  size_t cursor=0;
  while(true){
   size_t line=body.find("\r\n",cursor);
   while(line==std::string::npos){if(!more())throw std::runtime_error("Truncated chunk header");line=body.find("\r\n",cursor);}
   std::string sizeStr=body.substr(cursor,line-cursor);
   if(sizeStr.size()>16)throw std::runtime_error("Chunk size too long");
   const std::string hex=trim(sizeStr.substr(0,sizeStr.find(';')));
   if(hex.empty()||!std::all_of(hex.begin(),hex.end(),[](unsigned char c){return std::isxdigit(c)!=0;}))throw std::runtime_error("Invalid chunk length");
   size_t chunkSize=0;
   try{chunkSize=std::stoull(hex,nullptr,16);}catch(...){throw std::runtime_error("Invalid chunk length");}
   cursor=line+2;
   if(chunkSize==0){while(body.size()<cursor+2){if(!more())throw std::runtime_error("Truncated terminal chunk");}break;}
   if(bodyBytes+chunkSize>MAX_BODY)throw std::runtime_error("Body exceeds 2 MiB");
   while(body.size()<cursor+chunkSize+2){if(!more())throw std::runtime_error("Truncated chunk");}
   if(body.compare(cursor+chunkSize,2,"\r\n")!=0)throw std::runtime_error("Invalid chunk terminator");
   bodyBytes+=chunkSize;cursor+=chunkSize+2;
  }
 }else if(hasLength){
  while(body.size()<contentLength){if(!more())throw std::runtime_error("Truncated response body");}
  bodyBytes=contentLength;
 }else{
  while(more()){}
  if(body.size()>MAX_BODY)throw std::runtime_error("Body exceeds 2 MiB");
  bodyBytes=body.size();
 }
 return {status,bodyBytes,first_byte,milliseconds(start,clock::now()),chunked};
}
int main(int argc,char **argv){
#ifdef _WIN32
 WSADATA data{};
 if(WSAStartup(MAKEWORD(2,2),&data)!=0){std::cerr<<"Winsock startup failed\n";return 1;}
#endif
 try{
  if(argc!=2)throw std::runtime_error("Usage: layer-one-http-probe http://127.0.0.1:<port>/path");
  const auto dest=target(argv[1]);const auto rep=request(dest);
  std::cout<<"{\"status\":"<<rep.status<<",\"bytes\":"<<rep.bytes<<",\"firstByteMs\":"<<rep.first_byte_ms
   <<",\"totalMs\":"<<rep.total_ms<<",\"chunked\":"<<(rep.chunked?"true":"false")<<",\"transport\":\"C++ TCP HTTP/1.1\"}\n";
 }catch(const std::exception &error){
  std::cout<<"{\"error\":\""<<json_escape(error.what())<<"\"}\n";
#ifdef _WIN32
  WSACleanup();
#endif
  return 2;
 }
#ifdef _WIN32
 WSACleanup();
#endif
 return 0;
}
