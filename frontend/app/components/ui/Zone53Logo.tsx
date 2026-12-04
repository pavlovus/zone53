import React from "react";

interface Zone53LogoProps {
  className?: string;
  vertical?: boolean;
}

/** The six ZONE 53 letter paths in a 1864 x 590 box. Fill/stroke are inherited from the parent <g>. */
export function Zone53Paths() {
  return (
    <g transform="matrix(1,0,0,1,0.39,-0.021)" fillRule="nonzero">
      {/* Z */}
      <path d="M6.93,7.7L261.8,7.7L261.8,115.5L138.6,462L268.73,462L268.73,580.58L0,580.58L0,472.01L122.43,124.74L6.93,124.74L6.93,7.7Z" />
      {/* O */}
      <path d="M592.401,161.7L592.401,433.51C592.401,532.07 536.961,589.05 450.721,589.05L426.081,589.05C333.681,589.05 282.861,532.84 282.861,433.51L282.861,161.7C282.861,63.14 324.441,0 425.311,0L449.951,0C551.591,0 592.401,63.91 592.401,161.7ZM460.731,441.98L460.731,148.61C460.731,127.05 453.801,116.27 437.631,116.27C420.691,116.27 414.531,127.05 414.531,148.61L414.531,441.98C414.531,458.92 420.691,470.47 438.401,470.47C454.571,470.47 460.731,458.92 460.731,441.98Z" />
      {/* N */}
      <path d="M614.508,7.7L737.709,7.7L803.159,284.9L803.159,7.7L911.728,7.7L911.728,580.58L800.079,580.58L724.618,281.82L724.618,580.58L614.508,580.58L614.508,7.7Z" />
      {/* E */}
      <path d="M937.096,7.7L1175.03,7.7L1175.03,126.28L1062.61,126.28L1062.61,224.07L1152.7,224.07L1152.7,345.73L1062.61,345.73L1062.61,459.69L1179.65,459.69L1179.65,580.58L937.096,580.58L937.096,7.7Z" />
      {/* 5 */}
      <path d="M1403.15,327.25L1283.03,327.25L1283.03,7.7L1550.99,7.7L1550.99,120.89L1400.07,120.89L1400.07,217.91C1417.01,194.81 1442.42,166.32 1480.15,166.32L1487.85,166.32C1540.21,166.32 1562.54,210.98 1562.54,251.79L1562.54,468.16C1562.54,533.61 1517.88,589.05 1433.95,589.05L1403.15,589.05C1308.44,589.05 1277.64,532.07 1277.64,478.94L1277.64,370.37L1400.07,370.37L1400.07,455.84C1400.07,468.93 1403.92,477.4 1417.01,477.4C1428.56,477.4 1432.41,468.16 1432.41,455.84L1432.41,294.14C1432.41,282.59 1430.1,272.58 1417.78,272.58C1405.46,272.58 1403.15,283.36 1403.15,294.14L1403.15,327.25Z" />
      {/* 3 */}
      <path d="M1699.28,189.42L1584.55,189.42L1584.55,114.73C1584.55,55.44 1618.43,0.77 1704.67,0.77L1727,0.77C1814.01,0.77 1856.36,45.43 1856.36,114.73L1856.36,171.71C1856.36,223.3 1832.49,245.63 1817.09,255.64C1843.27,264.88 1863.29,291.06 1863.29,328.79L1863.29,460.46C1863.29,542.85 1810.16,589.05 1729.31,589.05L1706.98,589.05C1608.42,589.05 1578.39,530.53 1578.39,475.86L1578.39,368.06L1700.05,368.06L1700.05,452.76C1700.05,465.85 1705.44,473.55 1717.76,473.55C1730.08,473.55 1735.47,465.85 1735.47,452.76L1735.47,354.97C1735.47,341.11 1732.39,335.72 1718.53,335.72L1657.7,335.72L1657.7,219.45L1713.91,219.45C1727,219.45 1732.39,214.06 1732.39,199.43L1732.39,126.28C1732.39,110.11 1727.77,105.49 1715.45,105.49C1704.67,105.49 1699.28,110.88 1699.28,126.28L1699.28,189.42Z" />
    </g>
  );
}

export function Zone53Logo({
  className = "",
  vertical = false,
}: Zone53LogoProps) {
  // Desktop horizontal viewBox: 1864 x 590
  const horizontalViewBox = "0 0 1864 590";
  // Mobile vertical viewBox
  const verticalViewBox = "637 -637 590 1864";

  const paths = (
    <g fill="currentColor">
      <Zone53Paths />
    </g>
  );

  return (
    <svg
      className={`block select-none pointer-events-none drop-shadow-[0_4px_30px_rgba(255,255,255,0.2)] ${
        vertical ? "aspect-[590/1864]" : "w-full h-auto aspect-[1864/590] text-white"
      } ${className}`}
      viewBox={vertical ? verticalViewBox : horizontalViewBox}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      {vertical ? <g transform="rotate(90 932 295)">{paths}</g> : paths}
    </svg>
  );
}

/**
 * Just the "53" of the wordmark, sized to sit inline with display text (the Druk
 * subset has no digits). The viewBox crops the shared wordmark paths to 5 and 3.
 */
export function Numeral53({ className = "", title }: { className?: string; title?: string }) {
  return (
    <svg
      className={`numeral-53 inline-block ${className}`}
      viewBox="1276 0 588 590"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <g fill="currentColor">
        <Zone53Paths />
      </g>
    </svg>
  );
}
