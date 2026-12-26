export function LogoLoader({ label = "جارٍ التحميل" }: { label?: string }) {
  return (
    <div className="min-h-screen grid place-items-center" style={{ background: "radial-gradient(120% 120% at 50% 30%, #8e2a94 0%, #681369 55%, #3d0a40 100%)" }}>
      <div className="relative grid justify-items-center gap-5" role="status" aria-live="polite">
        <span className="zajil-ring" aria-hidden="true" />
        <span className="zajil-ring zajil-ring-delay" aria-hidden="true" />
        <svg viewBox="0 0 1932 1932" aria-hidden="true" className="zajil-bird-float relative w-44 h-44 overflow-visible">
          <g className="zajil-bird-group">
            <path
              className="zajil-wing-top"
              fill="#ffffff"
              d="M510,465 C500,600 540,720 640,800 C760,890 900,880 1000,900 C1100,925 1170,990 1180,1080 C1185,1150 1140,1200 1065,1230 C1110,1160 1125,1090 1110,1010 C1090,920 1020,870 920,850 C780,825 640,790 580,640 C540,540 515,500 510,465 Z"
            />
            <path
              fill="#efefef"
              d="M1078,760 C1120,700 1180,665 1245,665 C1300,668 1345,700 1352,720 C1400,715 1440,735 1462,752 C1400,745 1340,760 1300,820 C1260,880 1250,960 1250,1040 C1248,1060 1240,1075 1230,1085 C1230,1000 1220,920 1190,860 C1160,800 1120,775 1078,760 Z"
            />
            <path
              fill="#681369"
              d="M1175,765 C1200,735 1240,718 1280,725 C1300,728 1315,735 1322,738 C1305,748 1292,756 1280,762 C1245,740 1210,745 1175,765 Z"
            />
            <path
              className="zajil-wing-bottom"
              fill="#efefef"
              d="M570,822 C620,930 720,1010 840,1043 C880,1052 920,1045 930,1030 C960,1000 1000,965 1035,968 C1050,970 1065,976 1072,982 C1000,930 900,918 800,918 C700,918 630,880 570,822 Z"
            />
            <path
              className="zajil-wing-bottom"
              fill="#efefef"
              d="M1100,1065 C1090,1140 1050,1200 1000,1240 C920,1300 850,1300 780,1330 C700,1370 660,1440 645,1510 C665,1420 700,1340 760,1260 C840,1160 930,1110 1030,1100 C1070,1095 1090,1085 1100,1065 Z"
            />
          </g>
        </svg>
        <div className="zajil-loader-shadow" aria-hidden="true" />
        <div className="text-[#f6e9f7] font-bold">{label}</div>
        <div className="zajil-loader-bar" aria-hidden="true">
          <i />
        </div>
      </div>
    </div>
  );
}
