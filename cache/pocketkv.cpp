// PocketKV: bounded RESP2 subset, local snapshot persistence and snapshot replication.
// Build on macOS/Linux with c++ -std=c++17 -pthread -O2 pocketkv.cpp -o pocketkv
#include <algorithm>
#include <arpa/inet.h>
#include <chrono>
#include <csignal>
#include <cstring>
#include <fstream>
#include <iostream>
#include <list>
#include <mutex>
#include <string>
#include <thread>
#include <unordered_map>
#include <vector>
#include <unistd.h>
using namespace std;

using args = vector<string>;
using ms = chrono::milliseconds;
long long nowMs() {
    return chrono::duration_cast<ms>(chrono::system_clock::now().time_since_epoch()).count();
}
string bulk(const string& s) { return "$"+to_string(s.size())+"\r\n"+s+"\r\n"; }
string arrayResp(const args& v) {
    string out="*"+to_string(v.size())+"\r\n";
    for(const auto& a:v) out+=bulk(a);
    return out;
}
bool sendAll(int fd,const string& s) {
    for(size_t sent=0;sent<s.size();) {
        auto n=send(fd,s.data()+sent,s.size()-sent,0);
        if(n<=0) return false;
        sent+=n;
    }
    return true;
}
int number(const string& s,int limit) {
    if(s.empty()||s.size()>9||s.find_first_not_of("0123456789")!=string::npos) throw runtime_error("number");
    int n=stoi(s);
    if(n>limit) throw runtime_error("limit");
    return n;
}
struct Reader {
    int fd;
    string buffer;
    void readMore() {
        char data[8192];
        auto n=recv(fd,data,sizeof data,0);
        if(n<=0) throw runtime_error("closed");
        buffer.append(data,n);
    }
    string line() {
        size_t pos;
        while((pos=buffer.find("\r\n"))==string::npos) {
            if(buffer.size()>32) throw runtime_error("line");
            readMore();
        }
        string s=buffer.substr(0,pos);buffer.erase(0,pos+2);return s;
    }
    args readArray(int limit=8) {
        string h=line();
        if(h.empty()||h[0]!='*') throw runtime_error("array");
        int n=number(h.substr(1),limit);
        args v;
        while(n--) {
            h=line();
            if(h.empty()||h[0]!='$') throw runtime_error("bulk");
            size_t len=number(h.substr(1),4096);
            while(buffer.size()<len+2) readMore();
            if(buffer.compare(len,2,"\r\n")) throw runtime_error("terminator");
            v.push_back(buffer.substr(0,len));buffer.erase(0,len+2);
        }
        return v;
    }
};

struct Store {
    struct Entry { string value; long long expiry; list<string>::iterator position; };
    unordered_map<string,Entry> data;
    list<string> order;
    int capacity;
    void remove(const string& k) {
        auto it=data.find(k);
        if(it!=data.end()) {order.erase(it->second.position);data.erase(it);}
    }
    void expire() {
        auto now=nowMs();
        for(auto it=data.begin();it!=data.end();) {
            if(it->second.expiry && it->second.expiry<=now) {
                order.erase(it->second.position);it=data.erase(it);
            } else ++it;
        }
    }
    void put(const string& k,const string& v,long long deadline) {
        remove(k);
        if(data.size()>=size_t(capacity)){expire();if(data.size()>=size_t(capacity))remove(order.back());}
        order.push_front(k);data.emplace(k,Entry{v,deadline,order.begin()});
    }
    args dump() {
        expire();
        args result;
        for(auto it=order.rbegin();it!=order.rend();++it) {
            auto& e=data.at(*it);
            result.insert(result.end(),{*it,e.value,to_string(e.expiry)});
        }
        return result;
    }
    void restore(const args& v) {
        if(v.size()%3||v.size()>3*size_t(capacity))throw runtime_error("snapshot length");
        Store staged;staged.capacity=capacity;
        for(size_t i=0;i<v.size();i+=3)staged.put(v[i],v[i+1],stoll(v[i+2]));
        staged.expire();
        data.swap(staged.data);order.swap(staged.order);
    }
} store;

mutex gate;
string fileName;
int master=0;
bool snapshot() {
    string tmp=fileName+".tmp";
    ofstream f(tmp,ios::binary);
    f<<arrayResp(store.dump());f.close();
    return f.good() && rename(tmp.c_str(),fileName.c_str())==0;
}
string execute(args a) {
    if(a.empty())return "-ERR missing command\r\n";
    auto cmd=a[0];
    for(char& c:cmd)c=toupper((unsigned char)c);
    lock_guard<mutex> lock(gate);
    if(cmd=="PING"&&a.size()==1)return "+PONG\r\n";
    if(cmd=="DUMPALL"&&a.size()==1)return arrayResp(store.dump());
    if(cmd=="SAVE"&&a.size()==1)return snapshot()?"+OK\r\n":"-ERR snapshot failed\r\n";
    if(cmd=="KEYS"&&a.size()==2&&a[1]=="*"){
        store.expire();return arrayResp(args(store.order.begin(),store.order.end()));
    }
    if(a.size()<2)return "-ERR key required\r\n";
    string k=a[1];
    if(master&&(cmd=="DEL"||cmd=="SET"))return "-READONLY replica\r\n";
    if(cmd=="SET"&&(a.size()==3||a.size()==5)) {
        long long deadline=0;
        if(a.size()==5){
            int ttl=0;
            try{ttl=number(a[4],86400);}catch(...){}
            if((a[3]!="EX"&&a[3]!="ex")||!ttl)return "-ERR invalid TTL\r\n";
            deadline=nowMs()+1000LL*ttl;
        }
        store.put(k,a[2],deadline);return "+OK\r\n";
    }
    if(a.size()!=2)return "-ERR invalid arguments\r\n";
    auto it=store.data.find(k);
    if(it!=store.data.end()&&it->second.expiry&&it->second.expiry<=nowMs()){
        store.remove(k);it=store.data.end();
    }
    bool has=it!=store.data.end();
    if(cmd=="DEL"){store.remove(k);return has?":1\r\n":":0\r\n";}
    if(cmd=="GET"){
        if(!has)return "$-1\r\n";
        store.order.splice(store.order.begin(),store.order,it->second.position);
        return bulk(it->second.value);
    }
    if(cmd=="TTL"){
        auto end=has?it->second.expiry:0;
        return ":"+to_string(!has?-2:!end?-1:max(0LL,(end-nowMs()+999)/1000))+"\r\n";
    }
    return "-ERR unknown command\r\n";
}
sockaddr_in address(int port){
    sockaddr_in a{};a.sin_family=AF_INET;a.sin_port=htons(port);
    a.sin_addr.s_addr=htonl(INADDR_LOOPBACK);return a;
}
void follow(){
    auto a=address(master);
    for(;;){
        int fd=socket(AF_INET,SOCK_STREAM,0);
        timeval tv{2,0};
        setsockopt(fd,SOL_SOCKET,SO_RCVTIMEO,&tv,sizeof tv);
        if(connect(fd,(sockaddr*)&a,sizeof a)==0 && sendAll(fd,arrayResp({"DUMPALL"}))) {
            try{
                auto v=Reader{fd,{}}.readArray(30000);
                lock_guard<mutex> lock(gate);
                store.restore(v);
            }catch(...){cerr<<"Snapshot rejected\n";}
        }
        close(fd);this_thread::sleep_for(ms(500));
    }
}
void serve(int fd){
    Reader r{fd,{}};
    try{while(sendAll(fd,execute(r.readArray()))){}}
    catch(...){}
    close(fd);
}
int main(int argc,char** argv){
    signal(SIGPIPE,SIG_IGN);
    int port=argc>1?number(argv[1],65535):6380;
    store.capacity=argc>2?number(argv[2],10000):1000;
    if(!store.capacity||!port)return 1;
    fileName=argc>3?argv[3]:"pocket.snapshot";
    if(argc>4)master=number(argv[4],65535);
    ifstream f(fileName,ios::binary);
    if(f){
        string bytes((istreambuf_iterator<char>(f)),{});
        Reader reader{-1,bytes};
        store.restore(reader.readArray(30000));
    }
    int fd=socket(AF_INET,SOCK_STREAM,0),yes=1;
    setsockopt(fd,SOL_SOCKET,SO_REUSEADDR,&yes,sizeof yes);
    auto a=address(port);
    if(bind(fd,(sockaddr*)&a,sizeof a)<0||listen(fd,128)<0){perror("listen");return 1;}
    if(master)thread(follow).detach();
    cout<<"PocketKV on 127.0.0.1:"<<port<<endl;
    while(true){
        int client=accept(fd,nullptr,nullptr);
        if(client>=0)thread(serve,client).detach();
    }
}
