#include <math.h>
void splat(float*b,int W,int H,int n,const float*x,const float*y,const float*r,const float*a){
 for(int i=0;i<n;i++){float R=r[i]*2.6f;int x0=x[i]-R,x1=x[i]+R+1,y0=y[i]-R,y1=y[i]+R+1;if(x0<0)x0=0;if(y0<0)y0=0;if(x1>W-1)x1=W-1;if(y1>H-1)y1=H-1;float k=1.0f/(r[i]*r[i]);
 for(int v=y0;v<=y1;v++)for(int u=x0;u<=x1;u++){float dx=u-x[i],dy=v-y[i];b[v*W+u]+=a[i]*expf(-(dx*dx+dy*dy)*k);}}}
