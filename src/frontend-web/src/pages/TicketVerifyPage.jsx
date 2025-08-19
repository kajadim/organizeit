import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../api"; // <— koristi tvoj axios instance (baseURL: http://localhost:5148/api)

export default function TicketVerifyPage() {
  const [params] = useSearchParams();
  const tid = params.get("tid");
  const [state, setState] = useState({ loading: true, status: null, note: "" });

  const box = useMemo(() => {
    switch (state.status) {
      case "Active":   return { color: "#16a34a", title: "VALIDNA",        note: "Karta je važeća." };
      case "Used":     return { color: "#f59e0b", title: "VEĆ ISKORIŠĆENA", note: "Karta je već iskorišćena." };
      case "Invalid":  return { color: "#dc2626", title: "NEVAŽEĆA",       note: state.note || "Karta nije važeća." };
      case "NotFound": return { color: "#dc2626", title: "NEVAŽEĆA",       note: "Karta nije pronađena." };
      default:         return { color: "#6b7280", title: "PROVERA",        note: "U toku je provera..." };
    }
  }, [state]);

  useEffect(() => {
    if (!tid) {
      setState({ loading: false, status: "Invalid", note: "Nedostaje tid." });
      return;
    }

    let stop = false;
    (async () => {
      try {
        // Opcija B: kontroler [Route("api/[controller]")], klasa TicketInstanceController
        const res = await api.get(`http://192.168.1.24:7155/api/TicketInstance/verify/${tid}`);
        if (!stop) setState({
          loading: false,
          status: res.data?.status,
          note: res.data?.reason || ""
        });
      } catch (e) {
        if (!stop) setState({ loading: false, status: "Invalid", note: "Greška pri proveri." });
      }
    })();

    return () => { stop = true; };
  }, [tid]);

  return (
    <div style={wrap}>
      <div style={card}>
        <div style={{ ...badge, background: box.color }}>
          {state.loading ? "PROVERA..." : box.title}
        </div>
        {!state.loading && <div style={note}>{box.note}</div>}
      </div>
    </div>
  );
}

const wrap = {
  minHeight: "100vh",
  background: "#f7fafc",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 16
};
const card = {
  maxWidth: 520,
  width: "100%",
  background: "#fff",
  borderRadius: 14,
  boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
  padding: "28px 24px",
  textAlign: "center"
};
const badge = {
  display: "inline-block",
  padding: "10px 16px",
  borderRadius: 999,
  fontWeight: 700,
  letterSpacing: ".6px",
  color: "#fff"
};
const note = { marginTop: 14, color: "#374151" };
