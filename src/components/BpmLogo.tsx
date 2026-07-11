import React from "react";

interface BpmLogoProps {
  className?: string;
  size?: number;
}

export const BpmLogo: React.FC<BpmLogoProps> = ({ className = "", size = 120 }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 1000 1000"
      className={`${className}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      id="bpm-logo-svg"
    >
      {/* Outer Shield Border */}
      <path
        d="M 500 25 C 750 25, 930 25, 930 240 C 930 540, 750 820, 500 950 C 250 820, 70 540, 70 240 C 70 25, 250 25, 500 25 Z"
        fill="#b3b3b3"
        stroke="#1a1a1a"
        strokeWidth="15"
        id="shield-outer-border"
      />
      {/* Shield Core */}
      <path
        d="M 500 38 C 740 38, 915 38, 915 240 C 915 530, 740 805, 500 932 C 260 805, 85 530, 85 240 C 85 38, 260 38, 500 38 Z"
        fill="#1a1a1a"
        id="shield-core"
      />

      {/* Top Banner Partition */}
      <path
        d="M 85 240 L 915 240 L 915 240 C 915 240, 915 38, 500 38 C 85 38, 85 240, 85 240"
        fill="#121212"
        stroke="#cccccc"
        strokeWidth="6"
        id="top-banner-partition"
      />

      {/* Top Header Text "9° BPM" */}
      <text
        x="500"
        y="180"
        fill="#e5e7eb"
        fontSize="130"
        fontWeight="bold"
        fontFamily="sans-serif"
        textAnchor="middle"
        letterSpacing="2"
        id="top-banner-text"
      >
        9° BPM
      </text>

      {/* Checkered Grid Pattern Area (Damas / Xadrez) */}
      <g id="checkered-body" clipPath="url(#body-clip)">
        <defs>
          <clipPath id="body-clip">
            <path d="M 500 240 C 740 240, 915 240, 915 240 C 915 530, 740 805, 500 932 C 260 805, 85 530, 85 240 C 85 240, 260 240, 500 240 Z" />
          </clipPath>
        </defs>

        {/* Checkered squares using math coordinates to cover the entire layout */}
        {/* Draw Checkerboard Grid */}
        {(() => {
          const squares: React.ReactNode[] = [];
          const numCols = 12;
          const numRows = 12;
          const startX = 0;
          const startY = 240;
          const width = 1000 / numCols;
          const height = 700 / numRows;

          for (let r = 0; r < numRows; r++) {
            for (let c = 0; c < numCols; c++) {
              const isWhite = (r + c) % 2 === 1;
              if (isWhite) {
                squares.push(
                  <rect
                    key={`${r}-${c}`}
                    x={startX + c * width}
                    y={startY + r * height}
                    width={width + 1}
                    height={height + 1}
                    fill="#cccccc"
                    id={`checker-${r}-${c}`}
                  />
                );
              } else {
                squares.push(
                  <rect
                    key={`${r}-${c}`}
                    x={startX + c * width}
                    y={startY + r * height}
                    width={width + 1}
                    height={height + 1}
                    fill="#262626"
                    id={`checker-dark-${r}-${c}`}
                  />
                );
              }
            }
          }
          return squares;
        })()}
      </g>

      {/* Red Lightning Bolt (Raio Vermelho) */}
      <path
        d="M 900 260 L 180 830 L 360 840 L 180 830 L 400 520 L 300 515 L 900 260 Z"
        fill="#cc1111"
        stroke="#1a1a1a"
        strokeWidth="12"
        strokeLinejoin="round"
        id="red-lightning"
      />

      {/* MS State Map Shadow & Main outline */}
      {/* Handcrafted coordinate curve approximating MS map shape centered on the shield */}
      <path
        d="M 380 430 C 420 400, 480 390, 510 395 C 530 400, 560 380, 570 385 C 585 390, 580 410, 570 415 C 550 430, 590 440, 600 450 C 620 470, 680 490, 720 510 C 765 530, 770 545, 780 575 C 790 600, 785 620, 730 650 C 690 670, 710 700, 700 730 C 690 750, 675 760, 660 765 C 640 770, 630 750, 610 760 C 585 770, 570 820, 550 830 C 535 840, 510 850, 490 855 C 470 860, 460 820, 440 825 C 410 830, 400 805, 415 780 C 430 750, 400 750, 395 725 C 390 705, 420 690, 415 670 C 410 650, 360 630, 350 610 C 330 575, 305 550, 275 540 C 255 530, 250 510, 260 500 C 275 490, 290 495, 305 480 C 320 465, 350 455, 380 430 Z"
        fill="#0d0d0d"
        stroke="#ffffff"
        strokeWidth="12"
        strokeLinejoin="round"
        id="ms-map"
      />

      {/* Gray-White Diagonal Bar across the map */}
      {/* Uses clipping path to stay inside the map */}
      <g clipPath="url(#map-clip)">
        <defs>
          <clipPath id="map-clip">
            <path d="M 380 430 C 420 400, 480 390, 510 395 C 530 400, 560 380, 570 385 C 585 390, 580 410, 570 415 C 550 430, 590 440, 600 450 C 620 470, 680 490, 720 510 C 765 530, 770 545, 780 575 C 790 600, 785 620, 730 650 C 690 670, 710 700, 700 730 C 690 750, 675 760, 660 765 C 640 770, 630 750, 610 760 C 585 770, 570 820, 550 830 C 535 840, 510 850, 490 855 C 470 860, 460 820, 440 825 C 410 830, 400 805, 415 780 C 430 750, 400 750, 395 725 C 390 705, 420 690, 415 670 C 410 650, 360 630, 350 610 C 330 575, 305 550, 275 540 C 255 530, 250 510, 260 500 C 275 490, 290 495, 305 480 C 320 465, 350 455, 380 430 Z" />
          </clipPath>
        </defs>
        {/* Draw a thick diagonal bar */}
        <polygon
          points="200,800 650,300 750,350 300,850"
          fill="#cccccc"
          stroke="#999999"
          strokeWidth="4"
          id="diagonal-bar"
        />
      </g>

      {/* Redraw white boundary around map so bar is inside */}
      <path
        d="M 380 430 C 420 400, 480 390, 510 395 C 530 400, 560 380, 570 385 C 585 390, 580 410, 570 415 C 550 430, 590 440, 600 450 C 620 470, 680 490, 720 510 C 765 530, 770 545, 780 575 C 790 600, 785 620, 730 650 C 690 670, 710 700, 700 730 C 690 750, 675 760, 660 765 C 640 770, 630 750, 610 760 C 585 770, 570 820, 550 830 C 535 840, 510 850, 490 855 C 470 860, 460 820, 440 825 C 410 830, 400 805, 415 780 C 430 750, 400 750, 395 725 C 390 705, 420 690, 415 670 C 410 650, 360 630, 350 610 C 330 575, 305 550, 275 540 C 255 530, 250 510, 260 500 C 275 490, 290 495, 305 480 C 320 465, 350 455, 380 430 Z"
        fill="none"
        stroke="#ffffff"
        strokeWidth="10"
        id="ms-map-outline"
      />

      {/* Five-pointed White Star in the south (lower right part of MS) */}
      <polygon
        points="610,650 625,690 665,690 632,715 645,755 610,730 575,755 588,715 555,690 595,690"
        fill="#ffffff"
        stroke="#1a1a1a"
        strokeWidth="4"
        id="white-star"
      />
    </svg>
  );
};
