// Range Rover SWB, metres, with the mirrors extended.
// https://www.rangerover.com/en-gb/range-rover-frequently-asked-questions.html
// https://www.rangerover.com/content/dam/lrdx/pdfs/no/brochures/Range-Rover.pdf#page=17
export const parkingCar=Object.freeze({length:5.052,width:2.209,height:1.868,wheelbase:2.997})

export function parkingCenters(p){
  if(p.purpose==='one')return [0]
  if(p.purpose!=='two')return []
  // The 32 mm gap only keeps the two model mirrors visually separate.
  const d=Math.max((parkingCar.width+.032)/2,p.width*.216)
  return [-d,d]
}
