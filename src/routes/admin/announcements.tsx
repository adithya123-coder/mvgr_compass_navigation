import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Plus, Megaphone } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { getCurrentAdmin } from "@/lib/admin-auth.server";

export const Route = createFileRoute("/admin/announcements")({
  head: () => ({ meta: [{ title: "Announcements · Campus Navigator Admin" }] }),
  loader: async () => ({ admin: await getCurrentAdmin() }),
  component: AdminAnnouncements,
});

const CATEGORIES = ["Campus Notice", "Navigation Alert", "Path Closure", "Building Closure", "Emergency Notice", "Event Announcement"];

function AdminAnnouncements() {
  const { admin } = Route.useLoaderData();
  const navigate = useNavigate();
  const [composing, setComposing] = useState(false);
  useEffect(() => { if (!admin) navigate({ to: "/admin/login" }); }, [admin, navigate]);
  if (!admin) return null;

  return (
    <AdminLayout title="Announcements">
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 20 }}>
        <button onClick={() => setComposing(true)} className="adm-btn-primary" style={{ padding: "10px 18px", display: "flex", alignItems: "center", gap: 6, fontSize: "0.875rem" }}>
          <Plus size={14} /> New Announcement
        </button>
      </div>

      {composing && (
        <div className="adm-card" style={{ padding: 24, marginBottom: 20 }}>
          <h3 style={{ margin: "0 0 16px", fontSize: "1rem", fontWeight: 700, color: "var(--adm-text)" }}>New Announcement</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "var(--adm-text)", marginBottom: 5 }}>Title</label>
              <input placeholder="Announcement title…" className="adm-input" style={{ paddingTop: 10, paddingBottom: 10, paddingLeft: 12, paddingRight: 12 }} />
            </div>
            <div>
              <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "var(--adm-text)", marginBottom: 5 }}>Category</label>
              <select className="adm-input" style={{ paddingTop: 10, paddingBottom: 10, paddingLeft: 12, paddingRight: 12 }}>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "var(--adm-text)", marginBottom: 5 }}>Description</label>
              <textarea placeholder="Describe the announcement…" className="adm-input" rows={3} style={{ paddingTop: 10, paddingBottom: 10, paddingLeft: 12, paddingRight: 12, resize: "vertical" }} />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "var(--adm-text)", marginBottom: 5 }}>Priority</label>
                <select className="adm-input" style={{ paddingTop: 8, paddingBottom: 8, paddingLeft: 10, paddingRight: 10 }}>
                  {["Low", "Medium", "High", "Urgent"].map((p) => <option key={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "var(--adm-text)", marginBottom: 5 }}>Start Time</label>
                <input type="datetime-local" className="adm-input" style={{ paddingTop: 8, paddingBottom: 8, paddingLeft: 10, paddingRight: 10 }} />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "var(--adm-text)", marginBottom: 5 }}>End Time</label>
                <input type="datetime-local" className="adm-input" style={{ paddingTop: 8, paddingBottom: 8, paddingLeft: 10, paddingRight: 10 }} />
              </div>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button className="adm-btn-primary" style={{ padding: "10px 18px", fontSize: "0.875rem" }}>Save as Draft</button>
              <button className="adm-btn-primary" style={{ padding: "10px 18px", fontSize: "0.875rem", background: "var(--adm-grad-success)" }}>Publish</button>
              <button onClick={() => setComposing(false)} className="adm-btn-ghost" style={{ padding: "10px 18px", fontSize: "0.875rem" }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div className="adm-card" style={{ padding: 60, textAlign: "center" }}>
        <div style={{ marginBottom: 12, opacity: 0.3 }}><Megaphone size={36} /></div>
        <p style={{ margin: "0 0 4px", fontWeight: 600, color: "var(--adm-text)" }}>No announcements yet</p>
        <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--adm-muted)" }}>Create an announcement to notify campus users.</p>
      </div>
    </AdminLayout>
  );
}
