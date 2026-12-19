import { useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button, Tag, Spin, Result, message } from "antd";
import {
  PrinterOutlined,
  ArrowLeftOutlined,
  DownloadOutlined,
} from "@ant-design/icons";
import SuratTebusan, { useTebusan } from "./SuratTebusan";

const A4_WIDTH_PX = 794;

const statusColor = {
  draft: "default",
  menunggu_so: "orange",
  approved: "green",
  reject: "red",
  rejected: "red",
};

export default function TampilanTebusan() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, error } = useTebusan(id);
  const [downloading, setDownloading] = useState(false);
  const pdfRef = useRef(null);

  const handleDownload = async () => {
    try {
      setDownloading(true);
      const { toCanvas } = await import("html-to-image");
      const { jsPDF } = await import("jspdf");
      const node = pdfRef.current;

      if (document.fonts?.ready) await document.fonts.ready;
      await Promise.all(
        Array.from(node.querySelectorAll("img")).map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise((res) => {
                img.onload = img.onerror = res;
              }),
        ),
      );

      const opts = {
        pixelRatio: 2,
        backgroundColor: "#fff",
        cacheBust: true,
        width: A4_WIDTH_PX,
        filter: (n) =>
          !(
            n.nodeType === 1 &&
            n.children.length === 0 &&
            n.textContent.trim().startsWith("Geser ke samping")
          ),
      };
      await toCanvas(node, opts); // warm-up
      const canvas = await toCanvas(node, opts);

      const pdf = new jsPDF({
        unit: "mm",
        format: "a4",
        orientation: "portrait",
      });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      let w = pageW;
      let h = (canvas.height * pageW) / canvas.width;
      if (h > pageH) {
        h = pageH;
        w = (canvas.width * pageH) / canvas.height;
      }
      pdf.addImage(
        canvas.toDataURL("image/jpeg", 0.98),
        "JPEG",
        (pageW - w) / 2,
        0,
        w,
        h,
      );

      pdf.save(`form-tebusan-${id}.pdf`);
    } catch (e) {
      console.error("Gagal download PDF: ", e);
      message.error("Gagal membuat PDF");
    } finally {
      setDownloading(false);
    }
  };

  if (error) {
    return (
      <Result
        status="error"
        title={error}
        extra={<Button onClick={() => navigate(-1)}>Kembali</Button>}
      />
    );
  }

  if (!data) {
    return (
      <div style={{ textAlign: "center", padding: 60 }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <>
      <div className="sp-actions">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <Tag
            color={statusColor[data.status] ?? "default"}
            style={{ fontSize: 14, padding: "4px 12px", margin: 0 }}
          >
            {String(data.status ?? "-").toUpperCase()}
          </Tag>
          <span>
            Nomor Tebusan: <b>{data.nomorTebusan || "-"}</b>
          </span>
        </div>

        <div className="sp-actions-btn">
          <Button
            size="large"
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate("/tebusan")}
          >
            Kembali
          </Button>
          <Button
            size="large"
            icon={<DownloadOutlined />}
            loading={downloading}
            onClick={handleDownload}
          >
            Download PDF
          </Button>
          <Button
            size="large"
            type="primary"
            icon={<PrinterOutlined />}
            style={{ background: "#182b55" }}
            onClick={() => window.print()}
          >
            Cetak
          </Button>
        </div>
      </div>

      {/* Tampilan di layar */}
      <SuratTebusan data={data} />

      {/* Salinan khusus PDF: di luar layar, lebar A4 tetap */}
      <div
        aria-hidden="true"
        style={{ position: "fixed", left: -10000, top: 0, width: A4_WIDTH_PX }}
      >
        <div ref={pdfRef} style={{ width: A4_WIDTH_PX, background: "#fff" }}>
          <SuratTebusan data={data} />
        </div>
      </div>
    </>
  );
}
