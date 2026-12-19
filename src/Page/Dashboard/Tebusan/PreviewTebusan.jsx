import { useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button, Popconfirm, message } from "antd";
import {
  CheckOutlined,
  CloseOutlined,
  DownloadOutlined,
} from "@ant-design/icons";
import axios from "axios";
import SuratTebusan, { useTebusan } from "./SuratTebusan";

const PATH_TAMPILAN = (id) => `/tebusan/tampilan-tebusan/${id}`;
const PATH_SETELAH_REJECT = "/tebusan";
const A4_WIDTH_PX = 794;

const authHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("token")}`,
  Accept: "application/json",
});

export default function PreviewTebusan() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, error } = useTebusan(id);
  const [submitting, setSubmitting] = useState(null); // "approve" | "reject" | "download" | null
  const pdfRef = useRef(null);

  const fileName = `form-tebusan-${id}.pdf`;

  // Render salinan surat (off-screen) menjadi Blob PDF A4
  const generatePdfBlob = async () => {
    const { toCanvas } = await import("html-to-image");
    const { jsPDF } = await import("jspdf");

    const node = pdfRef.current;

    // tunggu font & gambar siap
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

    // render 2x (html-to-image kadang perlu dipanggil 2x agar gambar/font terbaca)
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

    // masukkan ke A4, skala proporsional agar muat
    const pdf = new jsPDF({
      unit: "mm",
      format: "a4",
      orientation: "portrait",
    });
    const pageW = pdf.internal.pageSize.getWidth(); // 210
    const pageH = pdf.internal.pageSize.getHeight(); // 297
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

    return pdf.output("blob");
  };

  // Upload PDF ke backend
  const uploadPdf = async () => {
    const blob = await generatePdfBlob();
    const   formData = new FormData();
    formData.append("file_pdf", blob, fileName); // sesuaikan nama field dengan backend
    await axios.post(
      `${import.meta.env.VITE_API_URL}/tebusan/upload-form-tebusan/${id}`,
      formData,
      { headers: authHeaders() }, // jangan set Content-Type manual
    );
  };

  // Download PDF ke komputer user
  const handleDownload = async () => {
    try {
      setSubmitting("download");
      const blob = await generatePdfBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error("Gagal download PDF: ", e);
      message.error("Gagal membuat PDF");
    } finally {
      setSubmitting(null);
    }
  };

  const updateStatus = async (action) => {
    const isApprove = action === "approve";
    try {
      setSubmitting(action);

      // Approve: simpan PDF dulu, baru ubah status
      if (isApprove) await uploadPdf();

      await axios.post(
        `${import.meta.env.VITE_API_URL}/update-draft/${id}`,
        { status: isApprove ? "menunggu_so" : "reject" }, // sesuaikan body dengan backend
        { headers: { ...authHeaders(), "Content-Type": "application/json" } },
      );

      if (isApprove) {
        message.success("Tebusan di-approve & PDF tersimpan");
        navigate(PATH_TAMPILAN(id));
      } else {
        message.success("Tebusan di-reject");
        navigate(PATH_SETELAH_REJECT);
      }
    } catch (e) {
      console.error("Gagal update status: ", e);
      message.error(e.response?.data?.message || "Gagal memperbarui status");
    } finally {
      setSubmitting(null);
    }
  };

  if (error) return <div>{error}</div>;
  if (!data) return <div>Memuat...</div>;

  const isDraft = data.status === "draft";
  const busy = Boolean(submitting);

  return (
    <>
      <div className="sp-actions">
        <span className="sp-status">
          Status: <b>{data.status}</b>
        </span>

        <div className="sp-actions-btn">
          <Button
            size="large"
            icon={<DownloadOutlined />}
            loading={submitting === "download"}
            disabled={busy && submitting !== "download"}
            onClick={handleDownload}
          >
            Download PDF
          </Button>

          {isDraft && (
            <>
              <Popconfirm
                title="Reject tebusan ini?"
                okText="Ya, reject"
                cancelText="Batal"
                okButtonProps={{ danger: true }}
                onConfirm={() => updateStatus("reject")}
                disabled={busy}
              >
                <Button
                  danger
                  size="large"
                  icon={<CloseOutlined />}
                  loading={submitting === "reject"}
                  disabled={busy && submitting !== "reject"}
                >
                  Reject
                </Button>
              </Popconfirm>

              <Popconfirm
                title="Approve tebusan ini?"
                okText="Ya, approve"
                cancelText="Batal"
                onConfirm={() => updateStatus("approve")}
                disabled={busy}
              >
                <Button
                  type="primary"
                  size="large"
                  icon={<CheckOutlined />}
                  loading={submitting === "approve"}
                  disabled={busy && submitting !== "approve"}
                  style={{ background: "#182b55" }}
                >
                  Approve
                </Button>
              </Popconfirm>
            </>
          )}
        </div>
      </div>

      {/* Tampilan di layar */}
      <SuratTebusan data={data} />

      {/* Salinan khusus PDF: di luar layar, lebar A4 tetap */}
      <div
        aria-hidden="true"
        style={{ position: "fixed", left: -10000, top: 0, width: A4_WIDTH_PX }}
      >
        <div
          id="pdf-root"
          ref={pdfRef}
          style={{ width: A4_WIDTH_PX, background: "#fff" }}
        >
          <SuratTebusan data={data} />
        </div>
      </div>
    </>
  );
}
