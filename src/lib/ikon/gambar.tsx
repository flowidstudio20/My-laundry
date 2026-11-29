import { ImageResponse } from "next/og";

// Ikon sementara: huruf "M" putih di atas biru toko. Ganti dengan logo asli bila sudah ada.
export function gambarIkon(ukuran: number) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0b4da2",
          color: "#ffffff",
          fontSize: ukuran * 0.62,
          fontWeight: 800,
          fontFamily: "sans-serif",
        }}
      >
        M
      </div>
    ),
    { width: ukuran, height: ukuran },
  );
}
