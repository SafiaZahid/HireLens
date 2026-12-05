import { useState } from "react";
import Modal from "./ui/Modal";
import Icon from "./ui/Icon";
import { Field } from "./ui";
import { interviewsApi } from "../api/endpoints";
import { useToast } from "../context/ToastContext";
import { localInputValue, toLocalInput } from "../utils/format";

/** Schedules an interview for a shortlisted application, or reschedules an existing one. */
export default function ScheduleModal({ application, interview, onClose, onDone }) {
  const toast = useToast();
  const editing = !!interview;
  const [form, setForm] = useState({
    scheduledDate: interview ? toLocalInput(interview.scheduledDate) : "",
    mode: interview?.mode || "Online",
    meetingLinkOrLocation: interview?.meetingLinkOrLocation || "",
    notes: interview?.notes || "",
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const name = application?.applicant?.name || interview?.applicant?.name;

  const submit = async () => {
    const er = {};
    if (!form.scheduledDate) er.scheduledDate = "Pick a date and time.";
    else if (new Date(form.scheduledDate) < new Date()) er.scheduledDate = "Choose a time in the future.";
    if (form.mode === "Online" && !/^https?:\/\/\S+\.\S+/i.test(form.meetingLinkOrLocation)) er.meetingLinkOrLocation = "Enter a valid meeting link (https://...).";
    if (form.mode === "In-Person" && form.meetingLinkOrLocation.trim().length < 3) er.meetingLinkOrLocation = "Enter the office address.";
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      const body = { ...form, scheduledDate: new Date(form.scheduledDate).toISOString() };
      const res = editing ? await interviewsApi.update(interview._id, body) : await interviewsApi.schedule({ ...body, application: application._id });
      toast.success(res.message);
      onDone();
    } catch (e) {
      setErrors({ form: e.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={editing ? "Reschedule interview" : `Schedule interview${name ? ` with ${name}` : ""}`} onClose={busy ? () => {} : onClose} dismissable={!busy}
      footer={<><button className="btn btn-ghost" onClick={onClose} disabled={busy}>Cancel</button><button className={`btn btn-primary ${busy ? "is-loading" : ""}`} onClick={submit} disabled={busy}>{busy && <span className="spinner" />}{editing ? "Save changes" : "Schedule & notify"}</button></>}>
      <div className="form-grid">
        <Field label="Date & time" htmlFor="when" error={errors.scheduledDate} className="full"><input id="when" type="datetime-local" className="input" min={localInputValue(5)} value={form.scheduledDate} onChange={set("scheduledDate")} /></Field>
        <Field label="Mode" htmlFor="mode"><select id="mode" className="select" value={form.mode} onChange={set("mode")}><option>Online</option><option>In-Person</option><option>Phone</option></select></Field>
        <Field label={form.mode === "Online" ? "Meeting link" : form.mode === "In-Person" ? "Office address" : "Phone note (optional)"} htmlFor="where" error={errors.meetingLinkOrLocation}>
          <input id="where" className="input" value={form.meetingLinkOrLocation} onChange={set("meetingLinkOrLocation")} placeholder={form.mode === "Online" ? "https://meet.google.com/..." : form.mode === "In-Person" ? "Street, city" : "Optional"} />
        </Field>
        <Field label="Notes for the candidate (optional)" htmlFor="notes" className="full"><textarea id="notes" className="textarea" style={{ minHeight: 80 }} value={form.notes} onChange={set("notes")} maxLength={1000} /></Field>
        {errors.form && <div className="notice full" role="alert"><Icon name="alert-triangle" size={18} />{errors.form}</div>}
      </div>
    </Modal>
  );
}
