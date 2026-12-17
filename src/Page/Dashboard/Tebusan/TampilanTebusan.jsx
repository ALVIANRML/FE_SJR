import { useParams, useNavigate } from "react-router-dom";
import { Button, Tag, Spin, Result } from "antd";
import { PrinterOutlined, ArrowLeftOutlined } from "@ant-design/icons";
import SuratTebusan, { useTebusan } from "./SuratTebusan";

const statusColor = {
  draft: "default",
  approved: "green",
  rejected: "red",
};

export default function TampilanTebusan() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, error } = useTebusan(id);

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
            type="primary"
            icon={<PrinterOutlined />}
            style={{ background: "#182b55" }}
            onClick={() => window.print()}
          >
            Cetak
          </Button>
        </div>
      </div>

      <SuratTebusan data={data} />
    </>
  );
}
