(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.TapeMechanismMath=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function geometry(loopSeconds){
    const raw=Math.max(5,Math.min(120,Number(loopSeconds)||10));
    const norm=clamp((raw-5)/(120-5),0,1);
    const leftX=132-42*norm,rightX=288+42*norm,y=78;
    return {raw,norm,leftX,rightX,y};
  }
  function pathD(leftX,rightX){
    const lx=Number(leftX),rx=Number(rightX);
    // RC173c: one mechanically legible continuous loop.
    // Start at the lower tangent of the left reel, travel through the head/roller area,
    // wrap the outside half of the right reel, return across the top, then wrap the
    // outside half of the left reel back to the lower tangent.
    const r=31, topY=47, bottomY=109, tapeY=145;
    const leftLead=Math.min(166,lx+36), rightLead=Math.max(257,rx-36);
    return [
      `M${lx} ${bottomY}`,
      `L${leftLead} ${tapeY}`,
      `L176 ${tapeY}`,
      `L194 ${tapeY}`,
      `L212 ${tapeY}`,
      // gentle, purposeful lower run beneath the capstan/pinch pair
      `Q226 ${tapeY-4} 235 ${tapeY-2}`,
      `Q246 ${tapeY+2} 257 ${tapeY}`,
      `L${rightLead} ${tapeY}`,
      `L${rx} ${bottomY}`,
      // outside half-wrap around right reel, lower tangent -> upper tangent
      `A${r} ${r} 0 0 0 ${rx} ${topY}`,
      // simple open upper return
      `L${lx} ${topY}`,
      // outside half-wrap around left reel, upper tangent -> lower tangent
      `A${r} ${r} 0 0 0 ${lx} ${bottomY}`,
      `Z`
    ].join(' ');
  }
  function componentGeometry(leftX,rightX){
    const lx=Number(leftX),rx=Number(rightX);
    // These points are derived from the unchanged RC173c path geometry.
    const leftLead=Math.min(166,lx+36);
    const rightLead=Math.max(257,rx-36);
    return {
      recordContactX:leftLead,
      recordTapeY:145,
      pinchContactX:228,
      pinchTapeY:145,
      capstanContactX:rightLead,
      capstanTapeY:145
    };
  }
  function phase(position,loopLength){
    const len=Math.max(.001,Number(loopLength)||.001);
    return (((Number(position)||0)%len)+len)%len/len;
  }
  function reelAngle(travelSeconds,radius=31,visualUnitsPerSecond=46){
    return -(Number(travelSeconds)||0)*(Number(visualUnitsPerSecond)||46)/Math.max(1,Number(radius)||31)*180/Math.PI;
  }
  function tapeOffset(travelSeconds,visualUnitsPerSecond=46){
    return -(Number(travelSeconds)||0)*(Number(visualUnitsPerSecond)||46);
  }
  function anchoredPathDistance(normalizedPhase,totalLength,anchorDistance){
    const total=Math.max(.001,Number(totalLength)||.001);
    const anchor=((Number(anchorDistance)||0)%total+total)%total;
    const ph=((Number(normalizedPhase)||0)%1+1)%1;
    return (anchor+ph*total)%total;
  }
  return {geometry,pathD,componentGeometry,phase,reelAngle,tapeOffset,anchoredPathDistance};
});
