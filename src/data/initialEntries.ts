import classEventsSticker from '../assets/images/pixel_class_event_sticker_1797473755052.jpg';
import type { BuiltinSectionId, EntryState, FolioEntry } from '../types/folio';

export const HERO_BANNER_IMAGE =
  'https://lh3.googleusercontent.com/aida/ALJJyrB9cnSCqOy3tD8rjJyA36dYC5JOziZVAzIn5Q2wckgq6pX0aGxHgf9WRNWSHYDruuKOJsnOycwNal2bEBksSH9N0kc4UhyJp1FbELfX2AXocq2MBMHcMkEMQKIa3zqqkIu2QMusS-MEHtsdg46YbIfuThr7WRAFev3fZFxpMJKfXn7snq-YK_Y5fOuX5hhMgIApVo7K7DIXO4BSKu0WHFByKQV3fAsWaVT6OI1UWH1ZG2rEm7Y2V4ob3iMQBxw';

export const DEFAULT_SKILLS: string[] = [
  'ROS 2 & SLAM',
  'FPGA / Verilog',
  'STM32 & C++',
  'PCB Design',
  'Computer Vision',
  'Rust CLI',
  'PID Control',
  '3D CAD',
];

export const DEFAULT_POSTER_FALLBACK =
  'https://lh3.googleusercontent.com/aida/ALJJyrDrdkfHbbEwTxM5s9D3fN0bS6Jyg5hDKZJhYYAqpIFDMHdzU_yFEo9mPVPzal6T0Mrv8ME30AEIWK6dY93krqm6Dgxe8YYwBHyAcB58cS0eRWRdgs_5OX_gsolQgD1Cgwa5tGUXV6kwmWO-31hn9R4yCDpQzyL8sSl0rb43xxF2T0b3e2w2eNZEmEelhpJnFQC75KZJEh5uQS4tYn2SZIZa8EXBTLG-HPOe4lTvY-dlJhEhP9ERNOAgOstIuzR0';

export const PIXEL_ART_COMPANIONS = {
  uni: {
    src: 'https://lh3.googleusercontent.com/aida/ALJJyrB3RNobWXZUC0zueGEMnps6UHFQNxCQj-VYll2zh3kLXqrL0jwhYWXQGBVI6iCDolYLD9ICgcKfR64VI5N4geE6COt2r92jY-QRFI75Qu-LOjOlgmNq-UXemhFyKiELrkHmeorUxcY3KmxXjWPktsfGUDLTDzoskNb0UAWlKn4nHRHIH_JrzPfhW5YZ-QfF9k_1Fhr8MmKrmaRt68Wlv4KN67jrypgNW1MLhxmFVZ6PYAPeoyInLnh--w',
    alt: 'Pixel art of me in brown hijab and long trench coat at my study table',
    caption: 'Study Mode',
  },
  personal: {
    src: 'https://lh3.googleusercontent.com/aida/ALJJyrDTW0hGt_dCl5vZJlGk77TUeO75fBPpbsTusPdYDAOuXk1pWmmpzYtm6j7TvlzzRpshtSjENDCnABhP5lmWZ4thJx2jTI8DSosUGzsLU7Mt77geEkJXUy8ZogMOJJD9bX_A9-2IAXcNd8Jf1NMEryyb19qKbkNO9ucPWFmVmFv7Z7CrB8Qa6Cukv96KGQyKmLpsw9XxBfF1EnQTWcW0q7XjpxDGEmzKr7HwKUhYwyayCuUXYLPZCNQBgjD8ZQbv',
    alt: 'Pixel art of me wearing glasses and gloves soldering a circuit board',
    caption: 'Soldering Bench',
  },
  competitions: {
    src: 'https://lh3.googleusercontent.com/aida/ALJJyrAXy-x2VBgF-64ZVbOQdQ8nS8TgaBig9h97ipa8kP1-YQZRnnM0kNlFe34xXP3unb3eeX0ztsfse7Pr-4S3yiwzLkbiSrSl8inHY7ZVbExf4URgG9hpJ5PS-ETlai7PkY7hGUqAn7ZVC4yHKUzX29F7VPi7i22n51cNwMLd_GG0jfbDJDu_9y2GU7Vc1ha2qvB1HCHGbEBxYBs2pN6z9VESjkvDpov48O3tPzS393LaaKPEsI0nu1dETr9c',
    alt: 'Pixel art of me wearing a brown hijab holding a golden competition trophy and award certificate',
    caption: 'Award Stage',
  },
  classEvents: {
    src: classEventsSticker,
    alt: 'Pixel art of me in brown hijab at a class seminar and workshop stage holding a notebook and microphone',
    caption: 'Class & Events',
  },
  motorbike: {
    src: 'https://lh3.googleusercontent.com/aida/ALJJyrDLxigrTcv_aphRT5AGxWKbIKRznZ4aY83Y3WdvNABqyWwuYcrMzcF6c65gmk7LnTioxeOGKA_iOhcyvnB3l2x9JIfDfKXSbUEVzUzmtwjRa7WNmuybI2I9Isd1n_-AqK-gJlQlz5SgsbF4BgUiCisiQeXY8ICDXHixiWZosbeYCDeGEVzkYFwWBfDvoyAg25SSqO5di6ycz61AJQSXQwG7VwiT_w9sbHTX1VbIsTpZSrklCkGzZDm6u2Wl',
    alt: 'Pixel art of me wearing helmet and jeans riding a red and black Keeway cruiser',
    caption: 'Keeway Cruiser',
  },
  archery: {
    src: 'https://lh3.googleusercontent.com/aida/ALJJyrC2X-BADMldPdIFmiUoqKkac5P-I_nFEn954O2A1lg8bTJpdD6qMC5N36VPsblKXS8ScSAD9S8DyVYgzK1Ne91YZh7Yj6eHg56q1QNxHgDWcH-oVjymwo-1cK1AXX0yoFdmX0pUlbVHNVa432MdAueqDU0DjeiDn8TabWB1iCanrWixSCe09olBYfW8_RadmVnnEhuraDzjYjWUNZeOHQxEXl9O7d6Z88bfk0jsOFd68-sthCugIK1ubrxS',
    alt: 'Pixel art of me in white shirt and grey baggy trousers holding archery bow and arrows',
    caption: 'Recurve Range',
  },
} as const;

export const SECTION_LABELS: Record<BuiltinSectionId, string> = {
  uni: 'Uni Project',
  personal: 'Personal Project',
  competitions: 'Competition',
  classEvents: 'Class Event & Experience',
  motorbike: 'Motorbike',
  archery: 'Archery',
};

export function parseYouTubeId(url: string | undefined): string {
  if (!url) return '';
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : '';
}

export const ENTRY_STATE_OPTIONS: EntryState[] = [
  'Starting',
  'In Progress',
  'Almost Finishing',
  'Completed',
  'On Hold',
  "Didn't Continue",
  'Awarded',
  'Logged',
];

export function getStateBadgeClass(state: EntryState): string {
  if (state === 'Awarded') return 'bg-tertiary text-on-tertiary';
  if (state === 'Starting') return 'bg-surface-container text-on-surface border border-outline-variant';
  if (state === 'In Progress') return 'bg-secondary-container text-on-secondary-container';
  if (state === 'Almost Finishing') return 'bg-secondary text-on-secondary';
  if (state === 'On Hold') return 'bg-warning/15 text-warning border border-warning/40';
  if (state === "Didn't Continue") return 'bg-surface-container-high text-error border border-error/40';
  if (state === 'Logged') return 'bg-tertiary-container text-on-tertiary-container';
  return 'bg-primary-container text-on-primary-container';
}

export const INITIAL_ENTRIES: FolioEntry[] = [
  {
    id: 'uni-rover',
    section: 'uni',
    categoryLabel: 'Uni Project',
    title: 'Autonomous LiDAR Rover',
    period: 'Oct – Dec 2025',
    year: '2025',
    state: 'Completed',
    rating: 4.8,
    rateNote: 'Learned PID tuning under tight battery weight limits.',
    poster:
      'https://lh3.googleusercontent.com/aida/ALJJyrDrdkfHbbEwTxM5s9D3fN0bS6Jyg5hDKZJhYYAqpIFDMHdzU_yFEo9mPVPzal6T0Mrv8ME30AEIWK6dY93krqm6Dgxe8YYwBHyAcB58cS0eRWRdgs_5OX_gsolQgD1Cgwa5tGUXV6kwmWO-31hn9R4yCDpQzyL8sSl0rb43xxF2T0b3e2w2eNZEmEelhpJnFQC75KZJEh5uQS4tYn2SZIZa8EXBTLG-HPOe4lTvY-dlJhEhP9ERNOAgOstIuzR0',
    youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ',
    describe:
      'Four-wheeled SLAM rover built for the junior mechatronics capstone using ROS 2 and an STM32 motor controller.',
    problem: 'Wheel slip on smooth lab tiles caused odometry drift and oscillatory turns during tight corridor runs.',
    solution: 'Fused wheel encoders with a 6-axis IMU via an Extended Kalman Filter and tuned anti-windup PID loops.',
    skillsNeeded: ['STM32 & C++', 'ROS 2 & SLAM', 'Circuit Wiring'],
    skillsLearned: ['Extended Kalman Filter', 'Anti-Windup PID Tuning'],
    comments: [
      {
        id: 'c-rover-1',
        author: 'Prof. Tan',
        date: 'Dec 18, 2025',
        text: 'Clean EKF covariance tuning—great stability on the final corridor demo.',
        unread: true,
      },
    ],
  },
  {
    id: 'pers-diary',
    section: 'personal',
    categoryLabel: 'Personal Project',
    title: 'Local-First Lab Notebook CLI',
    period: 'Feb 2026',
    year: '2026',
    state: 'Completed',
    rating: 4.9,
    rateNote: 'Use this every day for bench measurements.',
    poster:
      'https://lh3.googleusercontent.com/aida/ALJJyrDqdg4yK6FiSR5x3WKoDaNMDqWrihLeD2zj_uBV3BOFZTSU6G1jPV192aQzmwoRgXM470jRt-_Ie6grGNWUhQgcsfxBMcJ3bx2W6mA7XHKHkYjgDSzjAHfBLZAlCA6KdANuvVmax04Dt4vyiXxD9o1svGn4OkWFgilF4rg2Cq28NpqFyE58Hvbmv2WvpvfYSgqKtkSgY7NslLvVqgDfYbKA11dqb2aeD52rD0Nc2pPQNfrsAUVKwbM9RU87cg',
    youtubeUrl: 'https://youtu.be/ysz5S6PUM-U',
    describe: 'Fast Rust CLI that logs hardware test runs, timestamps oscilloscope screenshots, and exports Markdown.',
    problem: 'Scattered lab notes across sticky notes and phone photos made debugging regressions painful.',
    solution: 'Created a single-command capture workflow with git-backed daily logs.',
    skillsNeeded: ['Rust CLI', 'Git Workflows'],
    skillsLearned: ['Local-First Serialization', 'Automated Bench Logging'],
    comments: [
      {
        id: 'c-diary-1',
        author: 'Kenji',
        date: 'Feb 20, 2026',
        text: 'The screenshot auto-tagging saved me hours during finals.',
        unread: true,
      },
    ],
  },
  {
    id: 'comp-drone',
    section: 'competitions',
    categoryLabel: 'Competition',
    title: 'National Autonomous Drone Cup',
    period: 'Aug 2025',
    year: '2025',
    state: 'Awarded',
    rating: 5.0,
    rateNote: '1st Place — zero gate collisions in finals.',
    poster:
      'https://lh3.googleusercontent.com/aida/ALJJyrBsne-3HZylv604C9cmOJqpd1lv8rYIXQ-ZYiezV1nuJRi62QmA9pyp1VAz8fuDZRG7mh6Fx-FeteAhjr1e2vCmxG7c6IoI6l_nooM63NDk2_5UWVjlFr351cL5dSPq28VO1ssB_ScHBhA8h6RK0tLvSVmtE8IxlY5RRUjtPdvCTD3vhxtZjly4uy1wD3kqmXqEToyzNwtO18xuutjv5SOMlgIBU-OA9caJd1wjDs28oTz1vdLt-1cwAZDQNw',
    youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ',
    describe:
      'Custom 5-inch carbon quadcopter navigating color-coded indoor gates using optical flow and monocular vision.',
    problem: 'Arena stage spotlights washed out gate HSV thresholds during the afternoon heat.',
    solution: 'Switched to adaptive LAB color space thresholding and exposed an automatic gain cap.',
    skillsNeeded: ['Computer Vision', 'PCB Design', '3D CAD'],
    skillsLearned: ['LAB Color Thresholding', 'Monocular Gate Tracking'],
    comments: [
      {
        id: 'c-drone-1',
        author: 'Rina',
        date: 'Aug 29, 2025',
        text: 'Watching that final lap live was unreal!',
        unread: false,
      },
    ],
  },
  {
    id: 'exp-moto-1',
    section: 'motorbike',
    categoryLabel: 'Motorbike',
    title: 'Coastal Mountain Loop (320 km)',
    period: 'May 2026',
    year: '2026',
    state: 'Logged',
    rating: 4.8,
    rateNote: 'Crisp morning fog and smooth hairpin lines.',
    poster:
      'https://lh3.googleusercontent.com/aida/ALJJyrADwQ9Qjtqabu0z_Fo391QP4XZiLgCbi8keWEiOna87kTV0gBWgLmpmJhd_QscZJnIkjdp4Yv3AlLALEXnPYDIfjINTvpSyktZFD66YG2LpPC59RzqjaRs0v9CneW8IqmAI7ZU-v9l_xHbTLjIjU3yaXyOLC7tzJgVzH_INo6VDI2jE4B729zLF7WQ-KPQCKsdirwZOCttUnzlg4f-SxpMV2nluC6oidKbRr99MGN9f-zSod8n-mFAMo1od3w',
    youtubeUrl: 'https://youtu.be/ysz5S6PUM-U',
    describe: 'Dawn-to-dusk solo ride along the coastal ridge road testing new touring tires and suspension preload.',
    problem: 'Clutch cable stretched mid-climb, making downshifts stiff into tight switchbacks.',
    solution: 'Adjusted barrel free-play at the summit turnout and lubricated the pivot.',
    skillsNeeded: ['Throttle & Clutch Control', 'Pre-Ride Inspection'],
    skillsLearned: ['Field Cable Tensioning', 'Hairpin Line Selection'],
    comments: [],
  },
  {
    id: 'exp-arch-1',
    section: 'archery',
    categoryLabel: 'Archery',
    title: '70m Outdoor Recurve Tuning',
    period: 'Apr 2026',
    year: '2026',
    state: 'Logged',
    rating: 4.7,
    rateNote: 'Tightened 6-arrow group to 18 cm.',
    poster:
      'https://lh3.googleusercontent.com/aida/ALJJyrDKZn55ZkaeCIeX2exjICEEb0UvLc4DUQl42zl_rAEtBBZ7cwjIh5wWp1isye_9mlZXYx_LmVx1Cuueekcc2YWDfHh9Gh0x23yWPU1iMvrrnYYcziJ0goXntujpgYSwYLIhDbmXki8bJConELXU4prc9rs7yKpZnDzu2aR4uotbl-D8SfbdTFmx0RH4W-4304NdKdCPbhEacBd-zMCN9BtckkOf--PEZYO0Py7KT498KrrdLJFqXiA5kRAE',
    youtubeUrl: '',
    describe: 'Sunday morning bare-shaft tuning session dialing in plunger tension and brace height at 70 meters.',
    problem: 'Crosswind gusts pushed bare shafts 15 cm left of fletched groups.',
    solution: 'Stiffened plunger spring half a turn and timed release between gusts.',
    skillsNeeded: ['Recurve Anchor Consistency', 'Sight Calibration'],
    skillsLearned: ['Bare-Shaft Plunger Tuning', 'Crosswind Timing'],
    comments: [],
  },
  {
    id: 'class-event-1',
    section: 'classEvents',
    categoryLabel: 'Class Event & Experience',
    title: 'Robotics Lab Demo Day & Peer Workshop',
    period: 'Nov 2026',
    year: '2026',
    state: 'Logged',
    rating: 4.8,
    rateNote: 'Led hands-on STM32 wiring and sensor calibration Q&A for classmates.',
    poster: classEventsSticker,
    youtubeUrl: '',
    describe:
      'Department seminar and interactive workshop showcasing live sensor telemetry, debugging workflows, and team retrospectives.',
    problem: 'First-year attendees needed a quick visual way to trace SPI and I2C timing issues on the bench.',
    solution: 'Prepared a step-by-step logic analyzer walkthrough and live demo checklist during the session.',
    skillsNeeded: ['Technical Presentation', 'STM32 & C++'],
    skillsLearned: ['Workshop Facilitation', 'Live Bench Debugging'],
    comments: [],
  },
];
