"use strict";
function audit(d){
 const instruments=["NIRSpec_PRISM","NIRCam_F322W2","NIRSpec_G395H_NRS1"];
 if(d.points.some(p=>![p.wavelength_low_um,p.wavelength_high_um,p.transit_depth_ppm,p.uncertainty_ppm].every(Number.isFinite)||p.uncertainty_ppm<=0||p.wavelength_high_um<=p.wavelength_low_um))throw Error("Invalid spectral bin");
 const rows=instruments.map(instrument=>{
 const a=d.points.filter(p=>p.instrument===instrument&&p.wavelength_low_um>=3&&p.wavelength_high_um<=3.4);if(a.length<2)throw Error("Insufficient coverage");
 const w=a.reduce((s,p)=>s+1/p.uncertainty_ppm**2,0),mean=a.reduce((s,p)=>s+p.transit_depth_ppm/p.uncertainty_ppm**2,0)/w;
 return {instrument,n:a.length,covered_low_um:Math.min(...a.map(p=>p.wavelength_low_um)),covered_high_um:Math.max(...a.map(p=>p.wavelength_high_um)),weighted_depth_ppm:mean,formal_diagonal_error_ppm:1/Math.sqrt(w),chi2_constant:a.reduce((s,p)=>s+((p.transit_depth_ppm-mean)/p.uncertainty_ppm)**2,0),dof:a.length-1};
 });
 const contrasts=rows.flatMap((a,i)=>rows.slice(i+1).map(b=>({a:a.instrument,b:b.instrument,depth_difference_ppm:a.weighted_depth_ppm-b.weighted_depth_ppm,formal_independent_error_ppm:Math.hypot(a.formal_diagonal_error_ppm,b.formal_diagonal_error_ppm)})));
 return {source:"data/wasp39b_benchmark.json",doi:d.doi,window_um:[3,3.4],selection:"Only bins fully contained in the window; no interpolation",rows,contrasts,scope:"Descriptive common-window comparison, not exact matched spectral response; differences in bin coverage, wavelength structure, covariance and reduction systematics may affect the means. Formal errors assume independent bins and are not evidence for instrument offsets or atmospheric detections."};
}
module.exports=audit;
if(require.main===module){const fs=require("node:fs"),path=require("node:path");console.log(JSON.stringify(audit(JSON.parse(fs.readFileSync(path.join(__dirname,"../data/wasp39b_benchmark.json"),"utf8"))),null,2));}
