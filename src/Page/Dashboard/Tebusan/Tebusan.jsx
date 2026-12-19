import {
  Row,
  Col,
  Table,
  Input,
  DatePicker,
  Button,
  Card,
  Grid,
  Typography,
  Tag,
  Space,
  Tooltip,
  message,
} from "antd";
import {
  PlusOutlined,
  SearchOutlined,
  EyeOutlined,
  EditOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import dayjs from "dayjs";

const { RangePicker } = DatePicker;
const { Title, Text } = Typography;
const { useBreakpoint } = Grid;

const NAVY = "#182b55";

// sama seperti di BuatTebusan (sebaiknya dipindah ke satu file bersama)
const shOptions = [
  { label: "730278", value: 1 },
  { label: "123456", value: 2 },
  { label: "654321", value: 3 },
];

const statusColor = {
  draft: "default",
  approved: "green",
  rejected: "red",
};

// status yang boleh direvisi (sesuaikan dengan aturan bisnis)
const STATUS_BISA_REVISI = ["draft", "menunggu_so", "menunggu_qt"];

const labelSh = (v) =>
  shOptions.find((o) => String(o.value) === String(v))?.label ?? v ?? "-";

const tgl = (s) =>
  s ? dayjs(String(s).slice(0, 10)).format("DD/MM/YYYY") : "-";

export default function Tebusan() {
  const navigate = useNavigate();
  const screens = useBreakpoint();
  const isMobile = !screens.md;

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState("");
  const [range, setRange] = useState(null);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    const getTebusan = async () => {
      try {
        setLoading(true);
        const res = await axios.get(
          `${import.meta.env.VITE_API_URL}/get-tebusan`,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
              Accept: "application/json",
            },
          },
        );
        console.log("list tebusan:", res.data);

        // dukung bentuk { data: [...] } maupun { data: { data: [...] } } (paginate)
        const d = res.data?.data;
        setRows(Array.isArray(d) ? d : (d?.data ?? []));
      } catch (e) {
        console.error("Gagal mengambil tebusan: ", e.response?.data ?? e);
        message.error(
          e.response?.data?.message || "Gagal mengambil data tebusan",
        );
      } finally {
        setLoading(false);
      }
    };
    getTebusan();
  }, []);

  // Pencarian + filter tanggal (di sisi frontend)
  const filteredData = useMemo(() => {
    const kw = keyword.trim().toLowerCase();

    return rows.filter((r) => {
      const cocokKeyword =
        !kw ||
        [
          r.nomor_tebusan,
          r.metode_tebusan,
          labelSh(r.nomor_sh),
          r.nama_perusahaan,
          r.status,
        ].some((v) =>
          String(v ?? "")
            .toLowerCase()
            .includes(kw),
        );

      const cocokTanggal =
        !range ||
        !range[0] ||
        !range[1] ||
        (!dayjs(r.tanggal_tebus).isBefore(range[0], "day") &&
          !dayjs(r.tanggal_tebus).isAfter(range[1], "day"));

      return cocokKeyword && cocokTanggal;
    });
  }, [rows, keyword, range]);

  // draft -> halaman preview (ada Approve/Reject), selain itu -> tampilan akhir
  const bukaTebusan = (r) => {
    if (r.status === "draft") {
      navigate(`/tebusan/preview-tebusan/${r.id_tebusan}`);
    } else {
      navigate(`/tebusan/tampilan-tebusan/${r.id_tebusan}`);
    }
  };

  const bisaRevisi = (r) => STATUS_BISA_REVISI.includes(r.status);

  // revisi -> form BuatTebusan dalam mode edit
  const revisiTebusan = (r) =>
    navigate(`/tebusan/revisi-tebusan/${r.id_tebusan}`);

  const columns = [
    {
      title: "NO",
      width: 70,
      align: "center",
      render: (_, __, index) => (page - 1) * pageSize + index + 1,
    },
    {
      title: "Nomor Tebusan",
      dataIndex: "nomor_tebusan",
      width: 220,
      sorter: (a, b) =>
        String(a.nomor_tebusan ?? "").localeCompare(
          String(b.nomor_tebusan ?? ""),
        ),
      render: (v) => v || <Text type="secondary">-</Text>,
    },
    {
      title: "Nama PT",
      dataIndex: "nama_perusahaan",
      width: 220,
      ellipsis: true,
    },
    {
      title: "Metode Tebusan",
      dataIndex: "metode_tebusan",
      width: 140,
      sorter: (a, b) =>
        String(a.metode_tebusan ?? "").localeCompare(
          String(b.metode_tebusan ?? ""),
        ),
    },
    {
      title: "Segment Tebusan",
      dataIndex: "nomor_sh",
      width: 150,
      render: (v) => labelSh(v),
    },
    {
      title: "Tanggal Tebusan",
      dataIndex: "tanggal_tebus",
      width: 150,
      sorter: (a, b) =>
        dayjs(a.tanggal_tebus).valueOf() - dayjs(b.tanggal_tebus).valueOf(),
      render: (v) => tgl(v),
    },
    {
      title: "Status",
      dataIndex: "status",
      width: 120,
      filters: [
        { text: "Draft", value: "draft" },
        { text: "Menunggu SO", value: "menunggu_so" },
        { text: "Menunggu QT", value: "menunggu_qt" },
        { text: "Rejected", value: "rejected" },
      ],
      onFilter: (value, record) => record.status === value,
      render: (v) => (
        <Tag color={statusColor[v] ?? "default"}>
          {String(v ?? "-").toUpperCase()}
        </Tag>
      ),
    },
    {
      title: "Aksi",
      width: 100,
      align: "center",
      fixed: isMobile ? undefined : "right",
      render: (_, r) => (
        <Space size={4}>
          <Tooltip title="Lihat">
            <Button
              size="small"
              type="text"
              icon={<EyeOutlined />}
              onClick={() => bukaTebusan(r)}
            />
          </Tooltip>
          <Tooltip title={bisaRevisi(r) ? "Revisi" : "Tidak bisa direvisi"}>
            <Button
              size="small"
              type="text"
              icon={<EditOutlined />}
              disabled={!bisaRevisi(r)}
              onClick={() => revisiTebusan(r)}
            />
          </Tooltip>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ maxWidth: 1200, margin: "0 auto" }}>
      {/* Judul + tombol aksi */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 14,
        }}
      >
        <div>
          <Title level={4} style={{ margin: 0, color: NAVY }}>
            Tebusan
          </Title>
          <Text type="secondary">Daftar tebusan yang sudah dibuat.</Text>
        </div>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => navigate("/tebusan/buat-tebusan")}
          style={{ background: NAVY }}
          block={isMobile}
        >
          Buat Tebusan
        </Button>
      </div>

      <Card
        style={{
          borderRadius: 12,
          borderColor: "#e6e9f0",
          boxShadow: "0 1px 2px rgba(24, 43, 85, 0.05)",
        }}
        styles={{ body: { padding: isMobile ? 12 : 16 } }}
      >
        {/* Pencarian + filter tanggal */}
        <Row gutter={[12, 12]} style={{ marginBottom: 14 }}>
          <Col xs={24} md={12} lg={10}>
            <Input
              allowClear
              prefix={<SearchOutlined style={{ color: "#aaa" }} />}
              placeholder="Cari nomor, PT, metode, status..."
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value);
                setPage(1);
              }}
            />
          </Col>
          <Col xs={24} md={12} lg={10}>
            <RangePicker
              style={{ width: "100%" }}
              format="DD/MM/YYYY"
              value={range}
              onChange={(v) => {
                setRange(v);
                setPage(1);
              }}
            />
          </Col>
        </Row>

        <Table
          rowKey="id_tebusan"
          columns={columns}
          dataSource={filteredData}
          loading={loading}
          size={isMobile ? "small" : "middle"}
          scroll={{ x: "max-content" }}
          locale={{ emptyText: "Belum ada data tebusan" }}
          pagination={{
            current: page,
            pageSize,
            onChange: (p) => setPage(p),
            size: "small",
            simple: isMobile,
            showSizeChanger: false,
            showTotal: isMobile
              ? undefined
              : (total, r) => `${r[0]}-${r[1]} dari ${total} data`,
          }}
        />
      </Card>
    </div>
  );
}
