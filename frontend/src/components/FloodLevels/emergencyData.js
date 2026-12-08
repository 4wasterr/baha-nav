export const PH_EMERGENCY_HOTLINES = [
  {
    id: 'nat-911',
    agency: 'National Emergency Hotline',
    number: '911',
    tel: 'tel:911',
    roleEn: 'Medical, Fire & Police Rescue Dispatch',
    roleFil: 'Medikal, Sunog at Pulisya (24/7)',
    priority: true,
  },
  {
    id: 'mmda-136',
    agency: 'MMDA Flood & Traffic Control',
    number: '136',
    tel: 'tel:136',
    roleEn: 'Metro Manila Road Closures & Towing',
    roleFil: 'Lagay ng Baha at Trapiko sa Metro Manila',
    priority: true,
  },
  {
    id: 'redcross-143',
    agency: 'Philippine Red Cross',
    number: '143',
    tel: 'tel:143',
    roleEn: 'Ambulance, Water Rescue & Blood Services',
    roleFil: 'Ambulansya at Water Search & Rescue',
    priority: true,
  },
  {
    id: 'ndrrmc',
    agency: 'NDRRMC Operations Center',
    number: '(02) 8911-5061',
    tel: 'tel:+63289115061',
    roleEn: 'Typhoon & Disaster Rescue Coordination',
    roleFil: 'Koordinasyon sa Bagyo at Sakuna',
    priority: false,
  },
  {
    id: 'pagasa',
    agency: 'DOST-PAGASA Weather Hotline',
    number: '(02) 8284-0800',
    tel: 'tel:+63282840800',
    roleEn: 'Rainfall Warnings & Basin Flood Bulletins',
    roleFil: 'Babala sa Ulan at Antas ng Ilog',
    priority: false,
  },
]

export const METRO_HOSPITALS = [
  {
    id: 'pgh',
    name: 'Philippine General Hospital (PGH)',
    area: 'Manila',
    lat: 14.5778,
    lng: 120.9854,
    erPhone: '(02) 8554-8400',
    erTel: 'tel:+63285548400',
    linkedCorridors: ['MNL-02', 'PSY-01'],
    dryApproach: 'Roxas Blvd -> Padre Faura St (elevated westbound)',
    dryApproachFil: 'Roxas Blvd -> Padre Faura St (mas mataas na daan)',
  },
  {
    id: 'usth',
    name: 'UST Hospital',
    area: 'Manila',
    lat: 14.6115,
    lng: 120.9893,
    erPhone: '(02) 8731-3001',
    erTel: 'tel:+63287313001',
    linkedCorridors: ['MNL-01'],
    dryApproach: 'Dapitan St -> Lacson Ave north gate (avoids España ponding)',
    dryApproachFil: 'Dapitan St -> Lacson Ave north gate (iwas sa baha ng España)',
  },
  {
    id: 'jrmmc',
    name: 'Jose R. Reyes Memorial Medical Center',
    area: 'Manila',
    lat: 14.6134,
    lng: 120.9818,
    erPhone: '(02) 8711-9491',
    erTel: 'tel:+63287119491',
    linkedCorridors: ['MNL-03', 'MNL-01'],
    dryApproach: 'Tayuman St -> San Lazaro elevated lane',
    dryApproachFil: 'Tayuman St -> San Lazaro mas mataas na lane',
  },
  {
    id: 'eamc',
    name: 'East Avenue Medical Center',
    area: 'Quezon City',
    lat: 14.6416,
    lng: 121.0472,
    erPhone: '(02) 8928-0611',
    erTel: 'tel:+63289280611',
    linkedCorridors: ['QZN-01'],
    dryApproach: 'EDSA Northbound -> East Ave direct ER ramp',
    dryApproachFil: 'EDSA Northbound -> East Ave direktang ER ramp',
  },
  {
    id: 'stlukes-qc',
    name: "St. Luke's Medical Center (QC)",
    area: 'Quezon City',
    lat: 14.6226,
    lng: 121.0235,
    erPhone: '(02) 8723-0101',
    erTel: 'tel:+63287230101',
    linkedCorridors: ['QZN-01'],
    dryApproach: 'EDSA -> Quezon Ave -> E. Rodriguez Eastbound',
    dryApproachFil: 'EDSA -> Quezon Ave -> E. Rodriguez Eastbound',
  },
  {
    id: 'makatimed',
    name: 'Makati Medical Center',
    area: 'Makati',
    lat: 14.5591,
    lng: 121.0147,
    erPhone: '(02) 8888-8999',
    erTel: 'tel:+63288888999',
    linkedCorridors: ['MKT-01'],
    dryApproach: 'Ayala Ave -> Amorsolo St dry ER driveway',
    dryApproachFil: 'Ayala Ave -> Amorsolo St tuyong ER entrance',
  },
]

export function evaluateHospitalIngress(hospital, floodRows, maxSafeCm = 55) {
  const related = floodRows.filter((row) =>
    hospital.linkedCorridors.includes(row.nodeCode)
  )
  const maxDepth = related.reduce(
    (max, r) => Math.max(max, r.waterDepthCm),
    0
  )

  if (maxDepth > maxSafeCm) {
    return {
      status: 'detour',
      maxDepthCm: maxDepth,
    }
  }
  if (maxDepth > maxSafeCm - 12) {
    return {
      status: 'caution',
      maxDepthCm: maxDepth,
    }
  }
  return {
    status: 'clear',
    maxDepthCm: maxDepth,
  }
}
