// Neo-Brutalist Design System
export const designTokens = {
  colors: {
    // Primary palette
    bgPrimary: '#F7F7F5',      // Off-white
    bgSecondary: '#FFFFFF',    // Pure white
    textPrimary: '#101010',    // Near black
    textSecondary: '#737373',  // Gray
    border: '#111111',         // Dark gray
    workspace: '#161616',      // Workspace dark
    
    // Semantic
    success: '#000000',
    error: '#FF0000',
    warning: '#FFA500',
  },
  
  spacing: {
    xs: '4px',
    sm: '8px',
    md: '12px',
    lg: '16px',
    xl: '24px',
    xxl: '32px',
    xxxl: '48px',
  },

  typography: {
    display: {
      fontFamily: "'Space Grotesk', sans-serif",
      fontWeight: 600,
      fontSize: '56px',
      lineHeight: 1.1,
      letterSpacing: '-0.01em',
    },
    heading: {
      fontFamily: "'Space Grotesk', sans-serif",
      fontWeight: 600,
      fontSize: '32px',
      lineHeight: 1.2,
      letterSpacing: '-0.005em',
    },
    subheading: {
      fontFamily: "'Space Grotesk', sans-serif",
      fontWeight: 500,
      fontSize: '20px',
      lineHeight: 1.3,
    },
    bodyLg: {
      fontFamily: "'Inter', sans-serif",
      fontWeight: 400,
      fontSize: '16px',
      lineHeight: 1.5,
    },
    body: {
      fontFamily: "'Inter', sans-serif",
      fontWeight: 400,
      fontSize: '14px',
      lineHeight: 1.5,
    },
    caption: {
      fontFamily: "'Inter', sans-serif",
      fontWeight: 400,
      fontSize: '12px',
      lineHeight: 1.4,
    },
    monoSmall: {
      fontFamily: "'IBM Plex Mono', monospace",
      fontWeight: 400,
      fontSize: '11px',
      lineHeight: 1.4,
      letterSpacing: '0.02em',
    },
    monoBold: {
      fontFamily: "'IBM Plex Mono', monospace",
      fontWeight: 600,
      fontSize: '11px',
      lineHeight: 1.4,
      letterSpacing: '0.02em',
    },
  },

  borders: {
    thin: '1px solid',
    standard: '1.5px solid',
    thick: '2px solid',
  },

  shadows: {
    // Neo-brutalist hard shadows
    small: '2px 2px 0px rgba(0, 0, 0, 0.1)',
    medium: '4px 4px 0px rgba(0, 0, 0, 0.1)',
    large: '8px 8px 0px rgba(0, 0, 0, 0.15)',
    pressed: '1px 1px 0px rgba(0, 0, 0, 0.1)',
  },

  radius: {
    // Mostly square corners
    none: '0px',
    xs: '2px',
    sm: '4px',
  },

  transitions: {
    fast: 'all 0.15s ease-out',
    standard: 'all 0.3s ease-out',
    slow: 'all 0.5s ease-out',
  },
};

// Helper for creating bordered elements
export const borderClass = (position: 'all' | 'bottom' | 'right' = 'all') => {
  if (position === 'all') return `border`;
  if (position === 'bottom') return `border-b`;
  return `border-r`;
};
