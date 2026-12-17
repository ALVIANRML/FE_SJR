import "../../../assets/css/SuratPengantar.css";
import kop from "../../../assets/img/kop-surat.jpg"; // sesuaikan path
import { useEffect, useState } from "react";
import axios from "axios";

// sama seperti di BuatTebusan (sebaiknya dipindah ke satu file bersama)
const shOptions = [
  { label: "730278", value: 1 },
  { label: "123456", value: 2 },
  { label: "654321", value: 3 },
];

const rp = (n) => new Intl.NumberFormat("id-ID").format(Math.round(n));
const tgl = (s) =>
  new Date(String(s).slice(0, 10) + "T00:00:00").toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

// Petakan response API -> bentuk yang dipakai tampilan surat
export const mapTebusan = (d) => ({
  status: d.status,
  nomorTebusan: d.nomor_tebusan ?? "",
  penyetor: d.nama_perusahaan,
  sp: "730786", // belum ada di API
  sh:
    shOptions.find((o) => String(o.value) === String(d.nomor_sh))?.label ??
    d.nomor_sh,
  npwp: "01.100.887.7.124.000", // belum ada di API
  alamat: "Jl. Gagak Hitam No. 20 Ringroad Medan", // belum ada di API
  tanggal: d.tanggal_tebus,
  mengetahui: "PT. Pertamina Lubricants Sales Region I",
  penandatangan: "Herman Arbie, S.E",
  ppn: 0.11,
  pph: 0.003,
  minRows: 16,
  items: (d.items ?? []).map((i) => ({
    nama: `${i.nama_item} ${i.kemasan ?? ""}`.trim(),
    kode: i.kode_item ?? "", // belum ada di API
    qty: Number(i.jumlah) || 0,
    satuan: "BTL", // sesuaikan
    harga: Number(i.harga_tebus) || 0,
    disc: 0,
  })),
});

// Hook ambil detail tebusan
export function useTebusan(id) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    setData(null);
    setError(null);
    axios
      .get(`${import.meta.env.VITE_API_URL}/get-tebusan/${id}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
          Accept: "application/json",
        },
      })
      .then((res) => {
        console.log("response lengkap:", res.data);
        setData(mapTebusan(res.data.data));
      })
      .catch((e) => {
        console.error("error:", e.response?.status, e.response?.data);
        setError(e.response?.data?.message || "Gagal memuat tebusan");
      });
  }, [id]);

  return { data, error };
}

function Stamp() {
  return (
    <svg viewBox="0 0 120 80" className="sp-stamp">
      <g fill="none" stroke="#1d3f8f" strokeWidth="1.6" opacity=".8">
        <ellipse cx="60" cy="42" rx="36" ry="34" />
        <ellipse cx="60" cy="42" rx="24" ry="22" />
        <path d="M12 62 C40 40 80 20 112 8" stroke="#222" strokeWidth="1.4" />
      </g>
      <text
        x="60"
        y="44"
        fontSize="7"
        textAnchor="middle"
        fill="#1d3f8f"
        fontWeight="700"
      >
        PT. SAMUDRA
      </text>
      <text
        x="60"
        y="52"
        fontSize="7"
        textAnchor="middle"
        fill="#1d3f8f"
        fontWeight="700"
      >
        JAYA RAYA
      </text>
      <text x="60" y="76" fontSize="6" textAnchor="middle" fill="#1d3f8f">
        M E D A N
      </text>
    </svg>
  );
}

function Row({ k, v }) {
  return (
    <>
      <div>{k}</div>
      <div>:</div>
      <div>{v}</div>
    </>
  );
}

// Tampilan surat lengkap dengan kop + nomor tebusan
export default function SuratTebusan({ data }) {
  const rows = data.items.map((i) => {
    const hasil = i.qty * i.harga;
    return { ...i, hasil, net: hasil - i.disc };
  });
  const totalQty = rows.reduce((a, r) => a + r.qty, 0);
  const net = rows.reduce((a, r) => a + r.net, 0);
  const ppn = net * data.ppn;
  const pph = net * data.pph;
  const total = net + ppn + pph; // ubah ke net + ppn - pph bila PPH mengurangi
  const emptyCount = Math.max(0, data.minRows - rows.length);

  const meta = [
    ["Harap Diterima Penyetoran Dari", data.penyetor],
    ["Sold To Party (SP)", data.sp],
    ["Ship To Party (SH)", data.sh],
    ["NPWP", data.npwp],
    ["Alamat", data.alamat],
    ["Untuk Rek. Pertamina Sebesar", ""],
    ["Dengan Perincian Sbb", ""],
  ];
  const widths = [4, 25, 12, 5, 5, 10, 12, 8, 10, 11];
  const nums = [
    "1",
    "2",
    "3",
    "4",
    "5",
    "6 = 4 x 5",
    "7",
    "8 = 6 - 7",
    "9 = 8",
  ];

  return (
    <>
      <p className="sp-hint">Geser ke samping untuk melihat seluruh surat →</p>

      <div className="sp-scroll">
        <div className="sp-page" style={{ backgroundImage: `url(${kop})` }}>
          <div className="sp-content">
            <div className="sp-title">SURAT PENGANTAR PERMINTAAN PELUMAS</div>

            <div className="sp-meta">
              {meta.map(([k, v]) => (
                <Row key={k} k={k} v={v} />
              ))}
            </div>

            <div className="sp-date">Tanggal : {tgl(data.tanggal)}</div>
            <div className="sp-so">SO</div>

            <table>
              <colgroup>
                {widths.map((w, i) => (
                  <col key={i} style={{ width: w + "%" }} />
                ))}
              </colgroup>
              <thead>
                <tr>
                  <th>No.</th>
                  <th>Jenis Produk</th>
                  <th>Kode Produk</th>
                  <th colSpan={2}>Kwantitas</th>
                  <th>Harga Satuan (Rp)</th>
                  <th>Hasil Penjualan</th>
                  <th>Disc</th>
                  <th>Hasil Penjualan - Discount</th>
                  <th>Setoran Sebelum PPN &amp; PPH</th>
                </tr>
                <tr>
                  {nums.map((t, i) => (
                    <th
                      key={i}
                      colSpan={i === 3 ? 2 : 1}
                      style={{ fontSize: ".8cqw" }}
                    >
                      {t}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <td className="c">{i + 1}</td>
                    <td style={{ fontWeight: 700 }}>{r.nama}</td>
                    <td className="c" style={{ fontWeight: 700 }}>
                      {r.kode}
                    </td>
                    <td className="c">{r.qty}</td>
                    <td className="c">{r.satuan}</td>
                    <td className="r">{rp(r.harga)}</td>
                    <td className="r">{rp(r.hasil)}</td>
                    <td className="r">{r.disc ? rp(r.disc) : ""}</td>
                    <td className="r">{rp(r.net)}</td>
                    <td className="r">{rp(r.net)}</td>
                  </tr>
                ))}
                {Array.from({ length: emptyCount }, (_, i) => {
                  const isLast = i === emptyCount - 1;
                  return (
                    <tr key={"e" + i}>
                      {Array.from({ length: 10 }, (_, j) => (
                        <td
                          key={j}
                          style={
                            j === 1 && isLast ? { fontWeight: 700 } : undefined
                          }
                        >
                          {j === 1 && isLast && data.nomorTebusan
                            ? "No : " + data.nomorTebusan
                            : ""}
                        </td>
                      ))}
                    </tr>
                  );
                })}
                <tr className="sp-sum">
                  <td colSpan={3} className="c">
                    Jumlah
                  </td>
                  <td className="c">{totalQty}</td>
                  <td className="c">{rows[0]?.satuan}</td>
                  <td />
                  <td />
                  <td />
                  <td />
                  <td />
                </tr>
              </tbody>
            </table>

            <div className="sp-tot">
              <table>
                <tbody>
                  <tr>
                    <td>PPN</td>
                    <td className="r">{Math.round(data.ppn * 100)}%</td>
                    <td className="r">{rp(ppn)}</td>
                  </tr>
                  <tr>
                    <td>PPH</td>
                    <td className="r">
                      {String(data.pph * 100).replace(".", ",")}%
                    </td>
                    <td className="r">{rp(pph)}</td>
                  </tr>
                  <tr>
                    <td colSpan={2}>TOTAL SETORAN</td>
                    <td className="r">{rp(total)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="sp-sign">
              <div className="sp-col">
                Mengetahui,
                <br />
                {data.mengetahui}
                <div className="sp-line" />
              </div>
              <div className="sp-col">
                Distributor
                <br />
                PT. Samudra Jaya Raya
                <Stamp />
                <div className="sp-name">{data.penandatangan}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
