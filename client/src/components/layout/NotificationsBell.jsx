import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Icon from "../ui/Icon";
import { notificationsApi } from "../../api/endpoints";
import { timeAgo } from "../../utils/format";

const ICONS = { application_received: "user-plus", application_update: "clipboard", interview_scheduled: "calendar", interview_updated: "calendar", account: "shield", system: "info" };

export default function NotificationsBell() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const ref = useRef(null);

  const load = useCallback(async () => {
    try {
      const res = await notificationsApi.list();
      setItems(res.notifications);
      setUnread(res.unreadCount);
    } catch (_) { /* the bell is non-essential */ }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 45000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    if (!open) return undefined;
    const down = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const key = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key); };
  }, [open]);

  const openItem = async (n) => {
    setOpen(false);
    if (!n.isRead) {
      setItems((l) => l.map((x) => (x._id === n._id ? { ...x, isRead: true } : x)));
      setUnread((u) => Math.max(0, u - 1));
      notificationsApi.read(n._id).catch(() => {});
    }
    if (n.link) navigate(n.link);
  };
  const readAll = async () => {
    setItems((l) => l.map((x) => ({ ...x, isRead: true })));
    setUnread(0);
    notificationsApi.readAll().catch(() => {});
  };

  return (
    <div className="bell-wrap" ref={ref}>
      <button className="btn btn-ghost btn-icon" onClick={() => { setOpen((o) => !o); if (!open) load(); }} aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`} aria-expanded={open}>
        <Icon name="bell" size={20} />
        {unread > 0 && <span className="bell-dot">{unread > 9 ? "9+" : unread}</span>}
      </button>
      {open && (
        <div className="bell-panel" role="dialog" aria-label="Notifications">
          <div className="bell-head">
            <span>Notifications</span>
            {unread > 0 && <button className="btn btn-ghost btn-sm" onClick={readAll}>Mark all read</button>}
          </div>
          <div className="bell-list">
            {items.length === 0 ? (
              <div className="empty" style={{ padding: 32 }}><p>You're all caught up.</p></div>
            ) : (
              items.map((n) => (
                <button key={n._id} className={`bell-item ${n.isRead ? "" : "unread"}`} onClick={() => openItem(n)}>
                  <span className="stat-ic tone-blue" style={{ width: 38, height: 38, borderRadius: 12 }}><Icon name={ICONS[n.type] || "info"} size={18} /></span>
                  <span>
                    <b>{n.title}</b>
                    <span>{n.message}</span>
                    <small>{timeAgo(n.createdAt)}</small>
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
