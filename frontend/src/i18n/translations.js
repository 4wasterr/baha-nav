export const TRANSLATIONS = {
  en: {
    brandStatus: '01 · Online',
    brandFloodStatus: '02 · Street Levels',
    precipitationHeavy: 'Precipitation · Heavy',
    telemetryLive: 'Telemetry · Live',
    playRain: 'Play Rain',
    pauseRain: 'Pause Rain',
    nightStorm: 'Night Storm',
    dayLight: 'Daylight',
    sosLabel: 'SOS',
    sosFullLabel: 'SOS / Hotlines',
    portalKicker: 'USER NAVIGATION PORTAL · REAL-TIME ADVISORY',
    heroTitleLead: 'Navigate Safely Through',
    heroTitleHighlight: 'Flooded Roads',
    heroDesc:
      "Real-time spatial flood-depth mapping and passability intelligence calibrated to your vehicle's ground clearance and commuter corridor.",
    fromLabel: 'From:',
    toLabel: 'To:',
    editRoute: 'Edit Route',
    selectVehicleTitle: 'Select Your Vehicle',
    selectVehiclePrompt: 'Private · Public Commuting · Emergency Ambulance',
    selectVehicleCurrent: 'Current: {name} ({category})',
    classificationKicker: 'VEHICLE CLASSIFICATION',
    classificationInstruction:
      'Select a category below to calibrate flood clearance',
    openOptions: 'Open Options',
    activatePriority: 'Activate Priority',
    moreCount: '+{count} more',
    profileReady: '{name} Profile Ready',
    changeType: 'Change Type',
    proceedWith: 'Proceed with {name}',
    clearanceScale: 'Clearance Scale',
    scaleSafe: '0–15 cm Safe (Passable All)',
    scaleModerate: '15–45 cm Moderate (SUV / Jeep / Van)',
    scaleDeep: '45–70 cm Deep (Pick-up / Bus / Truck / Emergency)',

    // Route Setup Dialog
    routeSetupKicker: 'ROUTE CALIBRATION · PH-MNL-01',
    routeStep1Title: 'Where Are You Heading?',
    routeStep1Sub:
      'Enter your current location and destination before selecting a vehicle for flood-depth routing.',
    routeStep2Title: 'Confirm Your Destination',
    routeStep2Sub:
      'Verify your starting point and destination below before proceeding to vehicle selection.',
    stepEnterRoute: 'Enter Route',
    stepConfirmDest: 'Confirm Destination',
    currentLocationLabel: 'Current Location',
    useGps: 'Use GPS Coordinates',
    locating: 'Locating…',
    originHint: 'Where you are right now (street, barangay, or landmark).',
    originPlaceholder: 'e.g. Taft Ave, Manila',
    destinationLabel: 'Destination',
    destHint:
      'Where you are heading so we can check flooded roads along the way.',
    destPlaceholder: 'e.g. España Blvd, Manila',
    cancel: 'Cancel',
    reviewDest: 'Review Destination',
    confirmFromLabel: 'Current Location · From',
    confirmToLabel: 'Destination · To',
    confirmQuestion:
      'Is this destination correct? Confirm to proceed to vehicle selection.',
    editLocation: 'Edit Location',
    confirmProceedVehicles: 'Yes, Proceed to Vehicles',

    // Street Flood Page
    changeVehicle: 'Change Vehicle',
    maxShort: 'Max {cm} cm',
    floodStripTitle: 'LIVE STREET WATER LEVELS · VEHICLE CALIBRATED',
    liveApi: 'Live API',
    connectingApi: 'Connecting…',
    offlineSample: 'Offline · Sample Data',
    corridorsCount: '{count} CORRIDORS',
    refresh: 'Refresh',
    syncing: 'Syncing…',
    floodPageTitle: 'Current Street Flood Levels',
    floodPageSub:
      'Live street water depth and passability calibrated for {name} ({clearance}).',
    routeLabel: 'Route',
    kpiVehicle: '01 · Active Vehicle',
    kpiMaxSafe: 'Max Safe: {cm} cm ({inches}")',
    kpiPassable: '02 · Passable',
    kpiPassableSub: 'Streets within safe clearance',
    kpiCaution: '03 · Caution',
    kpiCautionSub: 'Streets near clearance limit',
    kpiImpassable: '04 · Impassable',
    kpiImpassableSub: 'Exceeds {cm} cm limit',

    // Map & Detour
    viewSplit: 'Split',
    viewMap: 'Map',
    viewList: 'List',
    detourHeader: 'ROUTE & DETOUR INTELLIGENCE',
    detourStatusSafe: 'Route Clear — Passable for {name}',
    detourStatusCaution: 'Caution — Flooded Sections Near Clearance Limit',
    detourStatusBlocked: 'Detour Recommended — Flooded Corridor Exceeds {cm} cm',
    directEta: 'Direct ETA: {mins} min ({km} km)',
    bypassEta: 'Dry Bypass ETA: {mins} min ({km} km)',
    bypassSuggested: 'Recommended Dry Bypass:',
    avoidingStreets: 'Avoiding: {streets}',
    searchStreet: 'Search Street',
    searchPlaceholder: 'Search street, district, or landmark...',
    passabilityLabel: 'Passability',
    filterAll: 'All',
    filterPassable: 'Passable',
    filterCaution: 'Caution',
    filterImpassable: 'Impassable',
    areaLabel: 'Area',
    allAreas: 'All Areas',
    sortLabel: 'Sort',
    sortDeepest: 'Deepest First',
    sortShallowest: 'Shallowest First',
    sortAlpha: 'Street A–Z',
    colStreet: 'Street / Corridor',
    colWaterLevel: 'Water Level',
    colTrend: 'Trend',
    colForVehicle: 'For {name}',
    colAdvisory: 'Advisory',
    onRoute: 'On Route',
    emptyMessage:
      'No monitored streets match your current search or filter criteria.',
    resetFilters: 'Reset Filters',
    depthReference: 'Depth Reference',
    depthDryRef: '0 cm Dry',
    depthGutterRef: '10–20 cm Gutter',
    depthKneeRef: '25–45 cm Half-Tire / Knee',
    depthWaistRef: '50–70+ cm Waist',

    // Emergency Dispatch
    emergencyDispatchKicker: 'PRIORITY TIER 1 · HOSPITAL & RESCUE INGRESS',
    emergencyDispatchTitle: 'Nearest Emergency Hospitals & Flood-Free Approaches',
    emergencyClear: 'Clear Ingress',
    emergencyCaution: 'Caution Approach',
    emergencyUseDry: 'Use Dry Approach',
    dryApproachLabel: 'Dry Approach:',
    callEr: 'Call ER',
    locateOnMap: 'Locate on Map',

    // PUV & Commuter Advisories
    commuterKicker: 'PUBLIC COMMUTER ADVISORY · RAIL, PUV & LIBRENG SAKAY',
    commuterTitle: 'Transit Lines, Terminals & Rescue Staging',
    showCommuterAdvisories: 'Show PUV & Transit Advisories',
    hideCommuterAdvisories: 'Hide PUV & Transit Advisories',
    railCarouselHeading: 'Rail & EDSA Bus Carousel',
    puvTerminalsHeading: 'PUV Terminals',
    librengSakayHeading: 'Libreng Sakay & Rescue Staging',

    // SOS Drawer
    sosKicker: 'EMERGENCY DISPATCH · PHILIPPINE HOTLINES',
    sosTitle: 'SOS & Rescue Hotlines',
    sosSub:
      'One-tap emergency calling and offline SMS location sharing for stranded motorists and commuters.',
    copySmsBtn: 'Copy GPS & Route for SMS',
    copiedSms: 'Copied! Ready to paste in SMS.',
    openSmsApp: 'Open SMS App',
    closeSos: 'Close SOS hotlines',

    // Live Hydrology & Radar
    hydrologyKicker: 'OPEN-METEO WEATHER + GLOFAS FLOOD API',
    hydrologyTitle: 'Live Metro Manila Rainfall & River Discharge',
    rainfallHeading: 'Rainfall Intensity (mm/h)',
    riverBasinsHeading: 'Major River Basins (m³/s)',
    rainAlertClear: 'No Rain',
    rainAlertLight: 'Light Rain',
    rainAlertYellow: 'Yellow Rainfall',
    rainAlertOrange: 'Orange Rainfall',
    rainAlertRed: 'Red Torrential',
    rainAlertUnknown: 'Unavailable',
    next6hRain: 'Next 6h: {mm} mm · {prob}% prob.',
    currentDischarge: 'Current Flow',
    peak7dDischarge: '7d Peak: {val} m³/s',
    riverNormal: 'Normal',
    riverElevated: 'Elevated',
    riverHigh: 'High Flow',
    hydrologyLoading: 'Syncing Open-Meteo hydrology…',
    hydrologyUnavailable: 'Live API unavailable (offline or blocked).',
    radarToggleOn: 'Live Radar: ON',
    radarToggleOff: 'Live Radar: OFF',
    radarPlay: 'Play Radar',
    radarPause: 'Pause Radar',
    radarLiveTime: 'Radar {time}',
    viaLaravelCache: 'Laravel API Cache',
    viaDirectApi: 'Direct Open-Meteo',
  },
  fil: {
    brandStatus: '01 · Online',
    brandFloodStatus: '02 · Antas ng Baha',
    precipitationHeavy: 'Pag-ulan · Malakas',
    telemetryLive: 'Telemetry · Aktibo',
    playRain: 'I-play ang Ulan',
    pauseRain: 'Ihinto ang Ulan',
    nightStorm: 'Night Storm',
    dayLight: 'Maliwanag',
    sosLabel: 'SOS',
    sosFullLabel: 'SOS / Hotline',
    portalKicker: 'PORTAL NG BYAHERO · LIVE NA BABALA SA BAHA',
    heroTitleLead: 'Ligtas na Bumyahe sa',
    heroTitleHighlight: 'Binahang Kalsada',
    heroDesc:
      'Live na gabay sa lalim ng baha at passability na nakatono sa taas ng sasakyan at rutang dadaanan mo.',
    fromLabel: 'Mula:',
    toLabel: 'Papunta:',
    editRoute: 'Palitan ang Ruta',
    selectVehicleTitle: 'Piliin ang Sasakyan',
    selectVehiclePrompt: 'Pribado · Pampubliko · Emergency Ambulance',
    selectVehicleCurrent: 'Napili: {name} ({category})',
    classificationKicker: 'URI NG SASAKYAN',
    classificationInstruction:
      'Pumili ng kategorya upang makalkula ang ligtas na lalim ng baha',
    openOptions: 'Buksan ang Opsyon',
    activatePriority: 'I-activate ang Priority',
    moreCount: '+{count} pa',
    profileReady: 'Handa na ang {name}',
    changeType: 'Palitan ang Uri',
    proceedWith: 'Magpatuloy gamit ang {name}',
    clearanceScale: 'Sukatan ng Lalim',
    scaleSafe: '0–15 cm Ligtas (Lahat ng Sasakyan)',
    scaleModerate: '15–45 cm Katamtaman (SUV / Jeep / Van)',
    scaleDeep: '45–70 cm Malalim (Pick-up / Bus / Truck / Emergency)',

    // Route Setup Dialog
    routeSetupKicker: 'GABAY SA RUTA · PH-MNL-01',
    routeStep1Title: 'Saan Ka Papunta?',
    routeStep1Sub:
      'Ilagay ang kasalukuyang lokasyon at destinasyon bago pumili ng sasakyan.',
    routeStep2Title: 'Kumpirmahin ang Destinasyon',
    routeStep2Sub:
      'Suriin kung tama ang iyong pinanggalingan at pupuntahan bago pumili ng sasakyan.',
    stepEnterRoute: 'Ilagay ang Ruta',
    stepConfirmDest: 'Kumpirmahin',
    currentLocationLabel: 'Kasalukuyang Lokasyon',
    useGps: 'Gamitin ang GPS',
    locating: 'Hinahanap…',
    originHint: 'Kung nasaan ka ngayon (kalye, barangay, o landmark).',
    originPlaceholder: 'hal. Taft Ave, Manila',
    destinationLabel: 'Destinasyon / Pupuntahan',
    destHint: 'Kung saan ka pupunta upang masuri ang baha sa daan.',
    destPlaceholder: 'hal. España Blvd, Manila',
    cancel: 'Kanselahin',
    reviewDest: 'Suriin ang Ruta',
    confirmFromLabel: 'Kasalukuyang Lokasyon · Mula',
    confirmToLabel: 'Destinasyon · Papunta',
    confirmQuestion:
      'Tama ba ang destinasyong ito? Kumpirmahin upang pumili ng sasakyan.',
    editLocation: 'Baguhin ang Lokasyon',
    confirmProceedVehicles: 'Tama, Pumili ng Sasakyan',

    // Street Flood Page
    changeVehicle: 'Palitan ang Sasakyan',
    maxShort: 'Hanggang {cm} cm',
    floodStripTitle: 'LIVE NA LALIM NG BAHA SA MGA KALYE',
    liveApi: 'Live API',
    connectingApi: 'Kumokonekta…',
    offlineSample: 'Offline · Sample Data',
    corridorsCount: '{count} KALYE',
    refresh: 'I-refresh',
    syncing: 'Nagsi-sync…',
    floodPageTitle: 'Antas ng Baha sa mga Kalye',
    floodPageSub:
      'Kasalukuyang lalim ng tubig at passability para sa {name} ({clearance}).',
    routeLabel: 'Ruta',
    kpiVehicle: '01 · Napiling Sasakyan',
    kpiMaxSafe: 'Ligtas: {cm} cm ({inches}")',
    kpiPassable: '02 · Ligtas Daanan',
    kpiPassableSub: 'Kalyeng kayang daanan',
    kpiCaution: '03 · Mag-ingat',
    kpiCautionSub: 'Malapit sa limit ng sasakyan',
    kpiImpassable: '04 · Hindi Madaanan',
    kpiImpassableSub: 'Lampas sa {cm} cm na limit',

    // Map & Detour
    viewSplit: 'Mapa + List',
    viewMap: 'Mapa',
    viewList: 'Listahan',
    detourHeader: 'GABAY SA RUTA AT LIGTAS NA DETOUR',
    detourStatusSafe: 'Ligtas ang Ruta — Pwedeng Dumaan ang {name}',
    detourStatusCaution: 'Mag-ingat — May Baha Malapit sa Limit ng Sasakyan',
    detourStatusBlocked: 'Mag-detour — May Bahang Lampas sa {cm} cm',
    directEta: 'Direktang ETA: {mins} min ({km} km)',
    bypassEta: 'Ligtas na Detour ETA: {mins} min ({km} km)',
    bypassSuggested: 'Inirerekomendang Ligtas na Daan:',
    avoidingStreets: 'Iiwasan: {streets}',
    searchStreet: 'Hanapin ang Kalye',
    searchPlaceholder: 'Maghanap ng kalye, lungsod, o lugar...',
    passabilityLabel: 'Kalagayan',
    filterAll: 'Lahat',
    filterPassable: 'Ligtas Daanan',
    filterCaution: 'Mag-ingat',
    filterImpassable: 'Hindi Madaanan',
    areaLabel: 'Lugar',
    allAreas: 'Lahat ng Lugar',
    sortLabel: 'Ayos',
    sortDeepest: 'Pinakamalalim Muna',
    sortShallowest: 'Pinakamababaw Muna',
    sortAlpha: 'Kalye A–Z',
    colStreet: 'Kalye / Ruta',
    colWaterLevel: 'Lalim ng Tubig',
    colTrend: 'Daloy',
    colForVehicle: 'Para sa {name}',
    colAdvisory: 'Abiso',
    onRoute: 'Nasa Ruta',
    emptyMessage: 'Walang kalyeng tumugma sa iyong hinahanap o filter.',
    resetFilters: 'I-reset ang Filter',
    depthReference: 'Gabay sa Lalim',
    depthDryRef: '0 cm Tuyo',
    depthGutterRef: '10–20 cm Hanggang Gutter',
    depthKneeRef: '25–45 cm Kalahating Gulong / Tuhod',
    depthWaistRef: '50–70+ cm Hanggang Baywang',

    // Emergency Dispatch
    emergencyDispatchKicker: 'PRIORITY TIER 1 · OSPITAL AT RESCUE INGRESS',
    emergencyDispatchTitle: 'Pinakamalapit na Ospital at Ligtas na Daan',
    emergencyClear: 'Maluwag ang Daan',
    emergencyCaution: 'Mag-ingat sa Daan',
    emergencyUseDry: 'Gamitin ang Tuyong Ruta',
    dryApproachLabel: 'Ligtas na Lapit:',
    callEr: 'Tawagan ER',
    locateOnMap: 'Tingnan sa Mapa',

    // PUV & Commuter Advisories
    commuterKicker: 'ABISO SA KOMYUTER · TREN, PUV AT LIBRENG SAKAY',
    commuterTitle: 'Lagay ng Tren, Terminal at Rescue Trucks',
    showCommuterAdvisories: 'Ipakita ang Abiso sa Komyuter',
    hideCommuterAdvisories: 'Itago ang Abiso sa Komyuter',
    railCarouselHeading: 'Tren at EDSA Bus Carousel',
    puvTerminalsHeading: 'Mga Terminal ng PUV',
    librengSakayHeading: 'Libreng Sakay at LGU Rescue',

    // SOS Drawer
    sosKicker: 'EMERGENCY DISPATCH · MGA HOTLINE SA PILIPINAS',
    sosTitle: 'SOS at Emergency Hotlines',
    sosSub:
      'Isang pindot na pantawag at offline SMS message para sa na-stranded na motorista at komyuter.',
    copySmsBtn: 'Kopyahin ang GPS at Ruta para sa SMS',
    copiedSms: 'Nakopya na! Handa nang i-paste sa SMS.',
    openSmsApp: 'Buksan ang SMS App',
    closeSos: 'Isara ang SOS hotlines',

    // Live Hydrology & Radar
    hydrologyKicker: 'OPEN-METEO WEATHER + GLOFAS FLOOD API',
    hydrologyTitle: 'Live na Pag-ulan at Antas ng mga Ilog',
    rainfallHeading: 'Buhos ng Ulan (mm/h)',
    riverBasinsHeading: 'Mga Pangunahing Ilog (m³/s)',
    rainAlertClear: 'Walang Ulan',
    rainAlertLight: 'Mahinang Ulan',
    rainAlertYellow: 'Yellow Rainfall',
    rainAlertOrange: 'Orange Rainfall',
    rainAlertRed: 'Red Torrential',
    rainAlertUnknown: 'Walang Koneksyon',
    next6hRain: 'Susunod na 6h: {mm} mm · {prob}% tsansa',
    currentDischarge: 'Agos Ngayon',
    peak7dDischarge: '7d Peak: {val} m³/s',
    riverNormal: 'Normal',
    riverElevated: 'Tumataas',
    riverHigh: 'Mataas ang Agos',
    hydrologyLoading: 'Kumukuha ng live hydrology…',
    hydrologyUnavailable: 'Hindi maabot ang live weather/flood API.',
    radarToggleOn: 'Live Radar: ON',
    radarToggleOff: 'Live Radar: OFF',
    radarPlay: 'I-play Radar',
    radarPause: 'Ihinto Radar',
    radarLiveTime: 'Radar {time}',
    viaLaravelCache: 'Laravel API Cache',
    viaDirectApi: 'Direct Open-Meteo',
  },
}

export function t(lang, key, params = {}) {
  const dict = TRANSLATIONS[lang] || TRANSLATIONS.en
  let str = dict[key] ?? TRANSLATIONS.en[key] ?? key
  for (const [paramKey, val] of Object.entries(params)) {
    str = str.replaceAll(`{${paramKey}}`, String(val))
  }
  return str
}

export function translateDepthLabel(lang, depthLabel) {
  if (lang !== 'fil') return depthLabel
  const map = {
    Dry: 'Tuyo',
    'Gutter Deep': 'Hanggang Gutter',
    'Half-Tire': 'Kalahating Gulong',
    'Knee Deep': 'Hanggang Tuhod',
    'Waist Deep': 'Hanggang Baywang',
  }
  return map[depthLabel] || depthLabel
}

export function translateTrend(lang, trend) {
  if (lang !== 'fil') {
    return trend === 'rising'
      ? 'Rising'
      : trend === 'subsiding'
        ? 'Subsiding'
        : 'Steady'
  }
  if (trend === 'rising') return 'Tumataas ang Tubig'
  if (trend === 'subsiding') return 'Bumababa'
  return 'Pantay'
}

export function translatePassability(lang, passability, waterDepthCm, maxSafeCm) {
  if (lang !== 'fil') return passability
  if (passability.status === 'passable') {
    return {
      status: 'passable',
      label: 'Ligtas Daanan',
      detail: waterDepthCm === 0 ? 'Tuyong kalsada' : 'Pasok sa ligtas na sukat',
    }
  }
  if (passability.status === 'caution') {
    return {
      status: 'caution',
      label: 'Mag-ingat',
      detail: 'Malapit sa limit ng sasakyan',
    }
  }
  return {
    status: 'impassable',
    label: 'Hindi Madaanan',
    detail: `+${waterDepthCm - maxSafeCm} cm lampas sa limit`,
  }
}
