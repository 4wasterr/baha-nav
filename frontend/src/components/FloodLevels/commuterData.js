export const TRANSIT_LINES = [
  {
    id: 'lrt-1',
    name: 'LRT-1',
    status: 'normal',
    noteEn: 'Operational (Baclaran – Fernando Poe Jr.); dry platform transfer at UN Ave.',
    noteFil: 'Bukas ang biyahe (Baclaran – FPJ); tuyo ang sakayan sa UN Ave.',
  },
  {
    id: 'lrt-2',
    name: 'LRT-2',
    status: 'caution',
    noteEn: 'Operational with speed restriction between Santolan & Marikina-Pasig.',
    noteFil: 'Bukas ngunit mabagal ang takbo sa Santolan hanggang Marikina.',
  },
  {
    id: 'mrt-3',
    name: 'MRT-3',
    status: 'normal',
    noteEn: 'Full line normal; elevated stations clear of Ortigas/Guadalupe flooding.',
    noteFil: 'Normal ang biyahe; mataas ang mga istasyon sa EDSA.',
  },
  {
    id: 'edsa-carousel',
    name: 'EDSA Bus Carousel',
    status: 'caution',
    noteEn: 'Slow queue at Ortigas underpass; using upper deck bypass lanes.',
    noteFil: 'Mabagal sa Ortigas underpass; dumadaan sa flyover deck.',
  },
]

export const PUV_TERMINALS = [
  {
    id: 'term-espana',
    name: 'España – Welcome UV & Jeepney Stop',
    corridorCode: 'MNL-01',
    modes: 'Jeep · E-Jeep · UV Express',
    noteEn: 'Boarding moved 150m toward Dapitan St due to knee-deep water.',
    noteFil: 'Inilipat ang sakayan 150m pa-Dapitan dahil hanggang tuhod ang baha.',
  },
  {
    id: 'term-maysilo',
    name: 'Maysilo Circle Tricycle & Jeep Hub',
    corridorCode: 'MDL-01',
    modes: 'Tricycle · Jeep',
    noteEn: 'Tricycle routes suspended; high-clearance jeeps staging on Shaw Blvd.',
    noteFil: 'Tigilas ang tricycle; mga jeep ay nasa Shaw Blvd muna.',
  },
  {
    id: 'term-araneta',
    name: 'Araneta – Quezon Ave Commuter Loading',
    corridorCode: 'QZN-01',
    modes: 'Bus · Jeep · Moto-Taxi',
    noteEn: 'Submerged loading bay; transfer via Quezon Ave footbridge.',
    noteFil: 'Lubog ang sakayan; lumipat sa footbridge sa Quezon Ave.',
  },
  {
    id: 'term-pitx-taft',
    name: 'Taft – EDSA Rotonda Terminal',
    corridorCode: 'PSY-02',
    modes: 'LRT-1 · MRT-3 · Bus · E-Jeep',
    noteEn: 'Dry concourse and covered bus bays; all PUV transfers active.',
    noteFil: 'Tuyo ang terminal; tuloy-tuloy ang sakayan ng bus at e-jeep.',
  },
]

export const RESCUE_STAGING_POINTS = [
  {
    id: 'ls-manila',
    title: 'Manila DRRMO Libreng Sakay 6x6',
    location: 'España cor. Lacson Ave & Lawton Plaza',
    scheduleEn: 'Active every 20 mins toward Quiapo / Taft',
    scheduleFil: 'Aktibo kada 20 minuto pa-Quiapo at Taft',
  },
  {
    id: 'ls-qc',
    title: 'QC Rescue Truck Staging',
    location: 'Welcome Rotonda & Quezon Ave Footbridge',
    scheduleEn: 'Stranded commuter shuttle along Araneta–E. Rodriguez',
    scheduleFil: 'Libreng sakay sa Araneta hanggang E. Rodriguez',
  },
  {
    id: 'ls-marikina',
    title: 'Marikina Rescue & MMDA Shuttle',
    location: 'SM Marikina Elevated Apron / Santolan LRT-2',
    scheduleEn: 'High-clearance ferrying to Cubao transfer hub',
    scheduleFil: 'Sakayan ng rescue truck pa-Cubao LRT-2',
  },
]
