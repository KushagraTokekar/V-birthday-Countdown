export interface MemoryPhoto {
  id: string;
  src: string;
  caption: string;
  dateLabel?: string;
  /** Desktop normalized sky position (percentage 0-100), kept clear of center countdown & focal faces */
  desktopPos: { x: number; y: number };
  /** Mobile normalized sky position (percentage 0-100) */
  mobilePos?: { x: number; y: number };
  rotation: number;
  size: 'sm' | 'md' | 'lg';
  depth: number;
  hideOnMobile?: boolean;
}

export interface EmotionalMessage {
  id: string;
  text: string;
}

export interface BirthdayConfig {
  personName: string;
  shortName: string;
  targetDateISO: string;
  subtitle: string;
  intro: {
    firstLine: string;
    secondLine: string;
    enterButtonText: string;
    skipButtonText: string;
  };
  emotionalMessages: EmotionalMessage[];
  celebration: {
    headline: string;
    paragraphs: string[];
    closing: string;
  };
  media: {
    mainBackgroundPhoto: string;
    blueprintPhoto?: string;
    floatingPhotos: MemoryPhoto[];
  };
  audio: {
    src: string;
    trackTitle: string;
    volume: number;
  };
  theme: {
    warmPeach: string;
    sunsetOrange: string;
    softLavender: string;
    champagne: string;
    cloudWhite: string;
    mutedGold: string;
    deepSunsetPurple: string;
  };
  animation: {
    /** 1.0 = normal speed; < 1 slower, > 1 faster */
    speedMultiplier: number;
    /** 1.0 = default particle count; 0.5 = lighter for low-power devices */
    particleDensity: number;
    /** Total duration in ms for blueprint-to-photo reconstruction */
    blueprintDurationMs: number;
    /** Interval in ms between rotating emotional messages */
    messageIntervalMs: number;
    /** Duration in ms each emotional message stays visible */
    messageVisibleMs: number;
  };
}

/**
 * Centralized configuration for "A Sky Full of Memories".
 * Replace photographs in `public/assets/` and update paths, captions,
 * messages, or music here without touching any animation logic.
 */
export const birthdayConfig: BirthdayConfig = {
  personName: 'Vanshika Raghuvanshi',
  shortName: 'Vanshika',
  // Interpreted in the visitor's local timezone (midnight of Dec 25, 2026)
  targetDateISO: '2026-12-25T00:00:00',
  subtitle: 'A Sky Full of Memories — Counting down to December 25, 2026',

  intro: {
    firstLine: 'Some people make ordinary moments unforgettable...',
    secondLine: 'And some memories deserve their own little universe.',
    enterButtonText: 'Enter Our Little Universe',
    skipButtonText: 'Skip intro',
  },

  emotionalMessages: [
    {
      id: 'msg-1',
      text: 'Some friendships become a part of your favourite memories.',
    },
    {
      id: 'msg-2',
      text: 'Every photograph holds a little piece of time.',
    },
    {
      id: 'msg-3',
      text: 'Some people make even the simplest days special.',
    },
    {
      id: 'msg-4',
      text: "And then there's you, Vanshika.",
    },
  ],

  celebration: {
    headline: 'HAPPY BIRTHDAY, VANSHIKA!',
    paragraphs: [
      'To one of the most important people in my life. I wish I could tell you what you mean to me...',
      'But there are no words made yet, to express just how greatful I am to have you in my life..',
      'May this new chapter bring you endless happiness, beautiful adventures, unexpected blessings, and everything your heart wishes for.',
      'Keep smiling, keep shining, and keep being wonderfully you.',
    ],
    closing: 'Happy Birthday, Vanshika!',
  },

  media: {
    // Replace with your main photograph in public/assets/background/
    mainBackgroundPhoto: '/assets/background/main-memory.png',
    // Optional pre-processed blueprint image. If omitted or unavailable,
    // the app generates an architectural blueprint dynamically from mainBackgroundPhoto.
    blueprintPhoto: '/assets/blueprint/main-memory-blueprint.png',
    floatingPhotos: [
      {
        id: 'mem-1',
        src: '/assets/memories/memory-1.png',
        caption: 'Sunsets & endless laughter',
        dateLabel: 'Golden Shore',
        desktopPos: { x: 9, y: 19 },
        mobilePos: { x: 16, y: 20 },
        rotation: -6,
        size: 'md',
        depth: 1.05,
      },
      {
        id: 'mem-2',
        src: '/assets/memories/memory-2.png',
        caption: 'One disposable camera and hours of stories',
        dateLabel: 'Afternoon Light',
        desktopPos: { x: 89, y: 20 },
        mobilePos: { x: 84, y: 22 },
        rotation: 5,
        size: 'md',
        depth: 0.92,
      },
      {
        id: 'mem-3',
        src: '/assets/memories/memory-3.png',
        caption: 'Rooftop fairy lights & lavender skies',
        dateLabel: 'Twilight Hours',
        desktopPos: { x: 7, y: 47 },
        mobilePos: { x: 14, y: 42 },
        rotation: 4,
        size: 'lg',
        depth: 1.18,
      },
      {
        id: 'mem-4',
        src: '/assets/memories/memory-4.png',
        caption: 'Windows down, chasing the horizon together',
        dateLabel: 'Coastal Drive',
        desktopPos: { x: 92, y: 49 },
        mobilePos: { x: 86, y: 44 },
        rotation: -5,
        size: 'lg',
        depth: 1.12,
      },
      {
        id: 'mem-5',
        src: '/assets/memories/memory-5.png',
        caption: 'Sparks in the dusk, wishing on ordinary evenings',
        dateLabel: 'Warm Dusk',
        desktopPos: { x: 11, y: 74 },
        mobilePos: { x: 20, y: 84 },
        rotation: -4,
        size: 'sm',
        depth: 0.85,
      },
      {
        id: 'mem-6',
        src: '/assets/memories/memory-6.png',
        caption: 'Wildflowers and long shadows on the hill',
        dateLabel: 'Hilltop Picnic',
        desktopPos: { x: 88, y: 75 },
        mobilePos: { x: 80, y: 84 },
        rotation: 7,
        size: 'sm',
        depth: 0.88,
      },
      {
        id: 'mem-7',
        src: '/assets/memories/memory-7.png',
        caption: 'Quiet moments that stay forever',
        dateLabel: 'Summer Breeze',
        desktopPos: { x: 21, y: 15 },
        rotation: 3.5,
        size: 'sm',
        depth: 0.72,
        hideOnMobile: true,
      },
      {
        id: 'mem-8',
        src: '/assets/memories/memory-8.png',
        caption: 'Always turning simple days into constellations',
        dateLabel: 'Evening Sky',
        desktopPos: { x: 79, y: 14 },
        rotation: -3.5,
        size: 'sm',
        depth: 0.74,
        hideOnMobile: true,
      },
    ],
  },

  audio: {
    // Replace with your own .mp3 / .wav file in public/assets/audio/
    src: '/assets/audio/ambient-dream.wav',
    trackTitle: 'Golden Hour Reverie',
    volume: 0.42,
  },

  theme: {
    warmPeach: '#F5B99C',
    sunsetOrange: '#E99B79',
    softLavender: '#B9A9D8',
    champagne: '#F4E4C7',
    cloudWhite: '#FFF9F1',
    mutedGold: '#D8B477',
    deepSunsetPurple: '#51466F',
  },

  animation: {
    speedMultiplier: 1.0,
    particleDensity: 1.0,
    blueprintDurationMs: 7200,
    messageIntervalMs: 8500,
    messageVisibleMs: 5600,
  },
};
