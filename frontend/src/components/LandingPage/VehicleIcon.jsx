export function SpatialUiIcon({ name, className = 'spatial-ui-icon' }) {
  const shared = {
    viewBox: '0 0 24 24',
    fill: 'none',
    className,
    'aria-hidden': true,
    focusable: false,
  }

  switch (name) {
    case 'rainCloud':
      return (
        <svg {...shared}>
          <path
            d="M6.5 14.5h10.25a3.75 3.75 0 0 0 .45-7.47A5.25 5.25 0 0 0 7 6.5a4 4 0 0 0-.5 8Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 17.5l-1 2.5M12.5 17.5l-1 2.5M16.5 17.5l-1 2.5"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>
      )
    case 'radar':
      return (
        <svg {...shared}>
          <circle cx="12" cy="12" r="2.2" fill="currentColor" />
          <path
            d="M16.2 7.8a6 6 0 0 1 0 8.4M7.8 16.2a6 6 0 0 1 0-8.4M19 5a10 10 0 0 1 0 14M5 19a10 10 0 0 1 0-14"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      )
    case 'vehicle':
      return (
        <svg {...shared}>
          <path
            d="M4.5 14.5 6.8 8.7A2 2 0 0 1 8.66 7.5h6.68a2 2 0 0 1 1.86 1.2l2.3 5.8M4 14.5h16a1 1 0 0 1 1 1v2.5a1 1 0 0 1-1 1h-1v-1.5H5V19H4a1 1 0 0 1-1-1v-2.5a1 1 0 0 1 1-1Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <circle cx="7.5" cy="15.8" r="1.1" fill="currentColor" />
          <circle cx="16.5" cy="15.8" r="1.1" fill="currentColor" />
        </svg>
      )
    case 'waves':
      return (
        <svg {...shared}>
          <path
            d="M3 9c2.2 0 2.8-1.5 4.5-1.5S9.8 9 12 9s2.8-1.5 4.5-1.5S18.8 9 21 9M3 15c2.2 0 2.8-1.5 4.5-1.5S9.8 15 12 15s2.8-1.5 4.5-1.5S18.8 15 21 15"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>
      )
    case 'chevron':
      return (
        <svg {...shared}>
          <path
            d="m6 9 6 6 6-6"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )
    case 'check':
      return (
        <svg {...shared}>
          <path
            d="m5 12.5 4.5 4.5 9.5-9.5"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )
    case 'close':
      return (
        <svg {...shared}>
          <path
            d="M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </svg>
      )
    case 'pause':
      return (
        <svg {...shared}>
          <rect x="6.5" y="5.5" width="3.5" height="13" rx="1" fill="currentColor" />
          <rect x="14" y="5.5" width="3.5" height="13" rx="1" fill="currentColor" />
        </svg>
      )
    case 'play':
      return (
        <svg {...shared}>
          <path
            d="M8 6.2a.8.8 0 0 1 1.22-.68l9.1 5.8a.8.8 0 0 1 0 1.36l-9.1 5.8A.8.8 0 0 1 8 17.8V6.2Z"
            fill="currentColor"
          />
        </svg>
      )
    case 'arrowRight':
      return (
        <svg {...shared}>
          <path
            d="M5 12h14m-5-5 5 5-5 5"
            stroke="currentColor"
            strokeWidth="1.85"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )
    case 'arrowUpRight':
      return (
        <svg {...shared}>
          <path
            d="M7 17 17 7M9 7h8v8"
            stroke="currentColor"
            strokeWidth="1.85"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )
    case 'arrowLeft':
      return (
        <svg {...shared}>
          <path
            d="M19 12H5m5-5-5 5 5 5"
            stroke="currentColor"
            strokeWidth="1.85"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )
    case 'search':
      return (
        <svg {...shared}>
          <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.75" />
          <path
            d="m16 16 4 4"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>
      )
    case 'trendUp':
      return (
        <svg {...shared}>
          <path
            d="M4 16 10 10l4 4 6-6m-5 0h5v5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )
    case 'trendFlat':
      return (
        <svg {...shared}>
          <path
            d="M4 12h15m-3-3 3 3-3 3"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )
    case 'trendDown':
      return (
        <svg {...shared}>
          <path
            d="M4 8l6 6 4-4 6 6m-5 0h5v-5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )
    case 'alert':
      return (
        <svg {...shared}>
          <path
            d="M12 4.2 3.5 19h17L12 4.2Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M12 10v4.2M12 16.7h.01"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </svg>
      )
    case 'locate':
      return (
        <svg {...shared}>
          <circle cx="12" cy="12" r="5.5" stroke="currentColor" strokeWidth="1.7" />
          <circle cx="12" cy="12" r="1.7" fill="currentColor" />
          <path
            d="M12 3v3.5M12 17.5V21M3 12h3.5M17.5 12H21"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      )
    case 'mapPin':
      return (
        <svg {...shared}>
          <path
            d="M12 20.5s6-5.6 6-10.3a6 6 0 1 0-12 0c0 4.7 6 10.3 6 10.3Z"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="10.2" r="2" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      )
    case 'edit':
      return (
        <svg {...shared}>
          <path
            d="M15.2 5.2 18.8 8.8 8.6 19H5v-3.6L15.2 5.2Z"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
        </svg>
      )
    case 'sun':
      return (
        <svg {...shared}>
          <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.75" />
          <path
            d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>
      )
    case 'moon':
      return (
        <svg {...shared}>
          <path
            d="M20.2 14.6A8.5 8.5 0 0 1 9.4 3.8a8.5 8.5 0 1 0 10.8 10.8Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
        </svg>
      )
    case 'phone':
      return (
        <svg {...shared}>
          <path
            d="M6.8 4.2h3.1l1.4 3.6-1.9 1.6a12 12 0 0 0 5.2 5.2l1.6-1.9 3.6 1.4v3.1a1.8 1.8 0 0 1-1.9 1.8A14.5 14.5 0 0 1 5 6.1a1.8 1.8 0 0 1 1.8-1.9Z"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
        </svg>
      )
    case 'map':
      return (
        <svg {...shared}>
          <path
            d="M3.5 6.2 9 4l6 2.2L20.5 4v13.8L15 20l-6-2.2L3.5 20V6.2Z"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M9 4v13.8M15 6.2V20" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      )
    case 'list':
      return (
        <svg {...shared}>
          <path
            d="M8.5 7h11.5M8.5 12h11.5M8.5 17h11.5M4.5 7h.01M4.5 12h.01M4.5 17h.01"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </svg>
      )
    case 'hospital':
      return (
        <svg {...shared}>
          <rect x="4" y="4" width="16" height="16" rx="2" stroke="currentColor" strokeWidth="1.7" />
          <path
            d="M12 8.2v7.6M8.2 12h7.6"
            stroke="var(--signal-emergency, #c81e1e)"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </svg>
      )
    case 'train':
      return (
        <svg {...shared}>
          <rect x="6" y="4" width="12" height="13" rx="2.5" stroke="currentColor" strokeWidth="1.7" />
          <path d="M6 11h12M9 17l-2 3M15 17l2 3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="9.2" cy="14" r="1" fill="currentColor" />
          <circle cx="14.8" cy="14" r="1" fill="currentColor" />
        </svg>
      )
    case 'copy':
      return (
        <svg {...shared}>
          <rect x="9" y="9" width="10.5" height="10.5" rx="1.2" stroke="currentColor" strokeWidth="1.7" />
          <path
            d="M5.5 15H5a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 5 3.5h8.5A1.5 1.5 0 0 1 15 5v.5"
            stroke="currentColor"
            strokeWidth="1.7"
          />
        </svg>
      )
    case 'globe':
      return (
        <svg {...shared}>
          <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.7" />
          <path
            d="M3.8 12h16.4M12 3.5a13 13 0 0 1 0 17M12 3.5a13 13 0 0 0 0 17"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>
      )
    case 'route':
      return (
        <svg {...shared}>
          <circle cx="6.5" cy="17.5" r="2.2" stroke="currentColor" strokeWidth="1.7" />
          <circle cx="17.5" cy="6.5" r="2.2" stroke="currentColor" strokeWidth="1.7" />
          <path
            d="M8.7 17.5h4.8a2.5 2.5 0 0 0 0-5h-3a2.5 2.5 0 0 1 0-5h4.8"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      )
    default:
      return null
  }
}

export default function VehicleIcon({ type, className = 'vehicle-svg-icon' }) {
  const shared = {
    viewBox: '0 0 48 32',
    fill: 'none',
    className,
    'aria-hidden': true,
    focusable: false,
  }

  switch (type) {
    case 'sedan':
      return (
        <svg {...shared}>
          <path
            d="M6 21L10 12C11.2 9.8 13.5 8.5 16 8.5H29C31.6 8.5 34 9.9 35.2 12.2L40 16.5L43 18C44.1 18.6 44.8 19.8 44.8 21V24H4V21H6Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M15 9.5L13 16.5H34L31 9.5" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="13" cy="24" r="4" fill="currentColor" />
          <circle cx="35" cy="24" r="4" fill="currentColor" />
        </svg>
      )
    case 'suv':
      return (
        <svg {...shared}>
          <path
            d="M5 22V14L9 7.5H31L36 14L43 15.5C44.2 15.8 45 16.8 45 18V23H4V22H5Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M11 8.5V14.5H33.5L30 8.5" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="13" cy="24" r="4.5" fill="currentColor" />
          <circle cx="35" cy="24" r="4.5" fill="currentColor" />
        </svg>
      )
    case 'pickup':
      return (
        <svg {...shared}>
          <path
            d="M4 15H18V8.5H29L34 15L43 16.5C44.2 16.7 45 17.8 45 19V23H4V15Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M21 9.5V15H32L28.5 9.5" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="12.5" cy="24" r="4.5" fill="currentColor" />
          <circle cx="35.5" cy="24" r="4.5" fill="currentColor" />
        </svg>
      )
    case 'van':
      return (
        <svg {...shared}>
          <path
            d="M5 23V9.5C5 8.1 6.1 7 7.5 7H34.5C36.5 7 38.3 8.1 39.2 9.9L43.5 17.5V23H5Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M9 10H22V15.5H9V10ZM25 10H36L39 15.5H25V10Z"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <circle cx="13" cy="24" r="4" fill="currentColor" />
          <circle cx="35" cy="24" r="4" fill="currentColor" />
        </svg>
      )
    case 'truck':
      return (
        <svg {...shared}>
          <rect x="3" y="6" width="26" height="16" rx="1.5" stroke="currentColor" strokeWidth="2" />
          <path
            d="M29 11H38.5L44 17V22H29V11Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="11" cy="24.5" r="4" fill="currentColor" />
          <circle cx="22" cy="24.5" r="4" fill="currentColor" />
          <circle cx="37" cy="24.5" r="4" fill="currentColor" />
        </svg>
      )
    case 'jeep':
      return (
        <svg {...shared}>
          <path
            d="M4 9H33L36 14.5L43.5 16C44.5 16.2 45 17.2 45 18.2V23H4V9Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M7 12.5H28M7 16H28" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M2 7H34" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <circle cx="12.5" cy="24" r="4" fill="currentColor" />
          <circle cx="36" cy="24" r="4" fill="currentColor" />
        </svg>
      )
    case 'bus':
      return (
        <svg {...shared}>
          <rect x="3" y="6" width="42" height="17" rx="3" stroke="currentColor" strokeWidth="2" />
          <path d="M7 10H41M7 15H41" stroke="currentColor" strokeWidth="1.5" />
          <path d="M16 10V15M25 10V15M34 10V15" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="12" cy="24.5" r="4" fill="currentColor" />
          <circle cx="36" cy="24.5" r="4" fill="currentColor" />
        </svg>
      )
    case 'ejeep':
      return (
        <svg {...shared}>
          <rect x="5" y="7" width="38" height="16" rx="4" stroke="currentColor" strokeWidth="2" />
          <path
            d="M9 11H26V16H9V11ZM30 11H39V20H30V11Z"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path d="M21 4L18 7H23L20 10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="13" cy="24.5" r="4" fill="currentColor" />
          <circle cx="35" cy="24.5" r="4" fill="currentColor" />
        </svg>
      )
    case 'tricycle':
      return (
        <svg {...shared}>
          <path
            d="M8 22V11C8 9.3 9.3 8 11 8H25L30 15.5H37L34 10H31"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="9" y="13" width="16" height="9" rx="2" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="16" cy="24" r="4" fill="currentColor" />
          <circle cx="38" cy="24" r="4" fill="currentColor" />
        </svg>
      )
    case 'taxi':
      return (
        <svg {...shared}>
          <rect x="19" y="5" width="9" height="3.5" rx="1" fill="currentColor" />
          <path
            d="M6 21L10 12C11.2 9.8 13.5 8.5 16 8.5H29C31.6 8.5 34 9.9 35.2 12.2L40 16.5L43 18C44.1 18.6 44.8 19.8 44.8 21V24H4V21H6Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="13" cy="24" r="4" fill="currentColor" />
          <circle cx="35" cy="24" r="4" fill="currentColor" />
        </svg>
      )
    case 'mototaxi':
    case 'habal':
      return (
        <svg {...shared}>
          <path
            d="M11 23L17 14H26L30 19H36L33 10H29"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M14 14H22" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="11" cy="24" r="4.5" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="37" cy="24" r="4.5" stroke="currentColor" strokeWidth="2.2" />
        </svg>
      )
    case 'ambulance':
      return (
        <svg {...shared}>
          <path d="M18 4H25V7H18V4Z" fill="var(--signal-emergency, #c81e1e)" />
          <path
            d="M5 23V9.5C5 8.1 6.1 7 7.5 7H32.5C34.5 7 36.3 8.1 37.2 9.9L43 17.5V23H5Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M17 11.5V18.5M13.5 15H20.5"
            stroke="var(--signal-emergency, #c81e1e)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="13" cy="24" r="4" fill="currentColor" />
          <circle cx="35" cy="24" r="4" fill="currentColor" />
        </svg>
      )
    default:
      return null
  }
}
