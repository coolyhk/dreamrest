import React from 'react';

interface FlagBadgeProps {
  code: 'JP' | 'US' | 'FR' | 'HK';
  width?: number;
  height?: number;
}

export const FlagBadge: React.FC<FlagBadgeProps> = ({ code, width = 30, height = 20 }) => {
  return (
    <span
      style={{
        display: 'inline-flex',
        borderRadius: 3,
        overflow: 'hidden',
        border: '1px solid #c89b54',
        boxShadow: '0 1px 4px rgba(0,0,0,0.45)',
        flexShrink: 0,
      }}
    >
      <svg width={width} height={height} viewBox="0 0 30 20" aria-label={code}>
        {code === 'JP' && (
          <>
            <rect width="30" height="20" fill="#faf6ee" />
            <circle cx="15" cy="10" r="5.5" fill="#c42b37" />
          </>
        )}
        {code === 'US' && (
          <>
            <rect width="30" height="20" fill="#f5efe6" />
            {[0, 3.07, 6.15, 9.23, 12.3, 15.38, 18.46].map((y, i) => (
              <rect key={i} y={y} width="30" height="1.54" fill="#b82c35" />
            ))}
            <rect width="12.5" height="10.7" fill="#213a6e" />
            <circle cx="3" cy="2.8" r="0.7" fill="#fff" />
            <circle cx="6.2" cy="2.8" r="0.7" fill="#fff" />
            <circle cx="9.4" cy="2.8" r="0.7" fill="#fff" />
            <circle cx="4.6" cy="5.4" r="0.7" fill="#fff" />
            <circle cx="7.8" cy="5.4" r="0.7" fill="#fff" />
            <circle cx="3" cy="8" r="0.7" fill="#fff" />
            <circle cx="6.2" cy="8" r="0.7" fill="#fff" />
            <circle cx="9.4" cy="8" r="0.7" fill="#fff" />
          </>
        )}
        {code === 'FR' && (
          <>
            <rect x="0" width="10" height="20" fill="#22407d" />
            <rect x="10" width="10" height="20" fill="#faf6ee" />
            <rect x="20" width="10" height="20" fill="#b82c35" />
          </>
        )}
        {code === 'HK' && (
          <>
            <rect width="30" height="20" fill="#b8222e" />
            {[0, 72, 144, 216, 288].map((deg) => (
              <ellipse
                key={deg}
                cx="15"
                cy="6.3"
                rx="1.8"
                ry="3.4"
                fill="#fffaf0"
                transform={`rotate(${deg} 15 10)`}
              />
            ))}
            <circle cx="15" cy="10" r="1.4" fill="#b8222e" />
          </>
        )}
      </svg>
    </span>
  );
};
