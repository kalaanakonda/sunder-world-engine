// Offline three-bounce diffuse transfer for SUNDER. The grid is in half metres.
// clang++ -O3 -std=c++17 -pthread bounce.cpp -o bake
#include <cmath>
#include <cstdio>
#include <vector>
#include <algorithm>
#include <thread>
#include <cstring>
#include <atomic>
using namespace std;
struct V {
 float x,y,z;
 V operator+(V b)const{return{x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return{x-b.x,y-b.y,z-b.z};}
 V operator*(float k)const{return{x*k,y*k,z*k};}
 V operator*(V b)const{return{x*b.x,y*b.y,z*b.z};}
 float dot(V b)const{return x*b.x+y*b.y+z*b.z;}
 V cross(V b)const{return{y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
 V unit()const{return (*this)*(1.f/sqrtf(max(1e-14f,dot(*this))));}
};
constexpr int W=192,H=72,D=336,N=W*H*D;
const V origin{-48,-4,-112};
struct Face {V a,b,c,color;};
struct Cell{V albedo;float sun;};
vector<Cell>cells(N);
int idx(int x,int y,int z){return (z*H+y)*W+x;}
float bound(float a){return max(.06f,min(a,.83f));}
void voxelize(Face f){
 auto a=(f.a-origin)*2,b=(f.b-origin)*2,c=(f.c-origin)*2;
 V ab=b-a,ac=c-a,bc=c-b,n=ab.cross(ac).unit();
 if(n.dot(n)<.5)return;
 V pa=n.cross(ab),pb=n.cross(bc),pc=n.cross(a-c);
 V v{bound(f.color.x),bound(f.color.y),bound(f.color.z)};
 int loX=max(0,int(floorf(min({a.x,b.x,c.x})))),hiX=min(W-1,int(floorf(max({a.x,b.x,c.x}))));
 int loY=max(0,int(floorf(min({a.y,b.y,c.y})))),hiY=min(H-1,int(floorf(max({a.y,b.y,c.y}))));
 int loZ=max(0,int(floorf(min({a.z,b.z,c.z})))),hiZ=min(D-1,int(floorf(max({a.z,b.z,c.z}))));
 for(int z=loZ;z<=hiZ;z++)for(int y=loY;y<=hiY;y++)for(int x=loX;x<=hiX;x++){
  V p{x+.5f,y+.5f,z+.5f};
  if(fabsf(n.dot(p-a))>.59f)continue;
  if(pa.dot(p-a)<-.02f||pb.dot(p-b)<-.02f||pc.dot(p-c)<-.02f)continue;
  cells[idx(x,y,z)].albedo=v;
 }
}
int trace(int x,int y,int z,V d,V& norm){
 const int sx=d.x>=0?1:-1,sy=d.y>=0?1:-1,sz=d.z>=0?1:-1;
 float dx=1.f/(fabsf(d.x)+1e-7f),dy=1.f/(fabsf(d.y)+1e-7f),dz=1.f/(fabsf(d.z)+1e-7f);
 float tx=dx*.5f,ty=dy*.5f,tz=dz*.5f;
 for(int i=0;i<240;i++){
  int axis;
  if(tx<ty&&tx<tz){x+=sx;tx+=dx;if(unsigned(x)>=W)return -1;axis=0;}
  else if(ty<tz){y+=sy;ty+=dy;if(unsigned(y)>=H)return -1;axis=1;}
  else{z+=sz;tz+=dz;if(unsigned(z)>=D)return -1;axis=2;}
  int j=idx(x,y,z);
  if(cells[j].albedo.x>0.f){
   norm=axis==0?V{-float(sx),0,0}:axis==1?V{0,-float(sy),0}:V{0,0,-float(sz)};return j;
  }
 }
 return -1;
}
unsigned hash32(unsigned i){i^=i>>16;i*=0x7feb352d;i^=i>>15;i*=0x846ca68b;i^=i>>16;return i;}
struct RNG {
 unsigned state;
 float next(){state=state*1664525+1013904223;return float(state>>8)/16777216.f;}
 V sphere(){float a=6.2831853f*next(),z=next()*2.f-1.f,r=sqrtf(max(0.f,1-z*z));return {cosf(a)*r,z,sinf(a)*r};}
};
template<class F> void parallel(int n,F fn){
 atomic<int>current(0);vector<thread>threads;
 for(int i=0;i<8;i++)threads.emplace_back([&](){for(;;){int j=current.fetch_add(1);if(j>=n)break;fn(j);}});
 for(auto& t:threads)t.join();
}
int main(int argc,char**argv){
 if(argc<3)return 1;
 FILE*in=fopen(argv[1],"rb");if(!in)return 2;
 Face f;while(fread(&f,sizeof f,1,in)==1)voxelize(f);fclose(in);
 bool arid=strstr(argv[1],"vesper");
 V sun=(arid?V{.55,.185,-.818}:V{-.48,.23,-.85}).unit();
 V warm=arid?V{2.0,1.12,.74}:V{2.6,1.72,1.14};
 parallel(D,[&](int z){
  V axis{};for(int y=0;y<H;y++)for(int x=0;x<W;x++){
   Cell& c=cells[idx(x,y,z)];if(c.albedo.x<=0)continue;
   c.sun=trace(x,y,z,sun,axis)==-1?1.f:0.f;
  }
 });
 constexpr int w=W/2,h=H/2,d=D/2;
 vector<V>probes(w*h*d),filtered(probes);
 parallel(d,[&](int k){
  for(int j=0;j<h;j++)for(int i=0;i<w;i++){
   int index=(k*h+j)*w+i;RNG r{hash32(index+892)};
   V sum{};float weight=0;
   for(int sample=0;sample<96;sample++){
    int x=i*2+(sample&1),y=j*2+((sample>>1)&1),z=k*2+((sample>>2)&1);
    if(cells[idx(x,y,z)].albedo.x>0)continue;
    V direction=r.sphere(),gain{1,1,1};
    float q=.84f+.34f*direction.y;
    gain=gain*q;weight+=q;
    for(int bounce=0;bounce<=3;bounce++){
     V normal{};
     int hit=trace(x,y,z,direction,normal);
     if(hit<0){
      float sky=max(.0f,min(1.f,direction.y+.18f));
      sum=sum+gain*(V{.27,.24,.22}*(1-sky)+V{.82,.91,1.02}*sky);break;
     }
     if(bounce==3)break;
     auto& c=cells[hit];gain=gain*c.albedo;
     sum=sum+gain*warm*(c.sun*max(0.f,sun.dot(normal)));
     direction=(normal+r.sphere()).unit();
     x=hit%W+int(normal.x);y=(hit/W)%H+int(normal.y);z=hit/(W*H)+int(normal.z);
    }
   }
   probes[index]=weight?sum*(1.f/weight):V{};
  }
 });
 // Dilate irradiance across thin geometry before trilinear reconstruction.
 for(int k=0;k<d;k++)for(int j=0;j<h;j++)for(int i=0;i<w;i++){
  V sum{};float wgt=0;
  for(int z=max(0,k-1);z<=min(d-1,k+1);z++)for(int y=max(0,j-1);y<=min(h-1,j+1);y++)for(int x=max(0,i-1);x<=min(w-1,i+1);x++){
   V v=probes[(z*h+y)*w+x];if(v.x<=0)continue;
   float q=(x==i?3:1)*(y==j?3:1)*(z==k?3:1);
   sum=sum+v*q;wgt+=q;
  }
  filtered[(k*h+j)*w+i]=sum*(1.f/max(1.f,wgt));
 }
 FILE*out=fopen(argv[2],"wb");if(!out)return 3;
 for(auto p:filtered)for(float a:{p.x,p.y,p.z})fputc(min(255,int(a*145+.5)),out);
 fclose(out);printf("Wrote %zu probes\n",filtered.size());
}
