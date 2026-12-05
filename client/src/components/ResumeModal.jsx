import Modal from "./ui/Modal";
import Icon from "./ui/Icon";

/** In-app resume preview. PDFs render inline; DOCX is shown through the Office viewer when the URL is public. */
export default function ResumeModal({ url, name, onClose }) {
  const isPdf = /\.pdf(\?|$)/i.test(url) || /\.pdf$/i.test(name || "");
  const isLocal = /localhost|127\.0\.0\.1/.test(url);
  const src = isPdf ? url : `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url)}`;
  return (
    <Modal
      size="lg"
      title={name || "Resume preview"}
      onClose={onClose}
      footer={
        <>
          <a className="btn btn-outline" href={url} target="_blank" rel="noreferrer"><Icon name="external-link" size={16} />Open in new tab</a>
          <a className="btn btn-primary" href={url} download><Icon name="download" size={16} />Download</a>
        </>
      }
    >
      {!isPdf && isLocal ? (
        <div className="empty"><Icon name="file-text" size={32} /><p>DOCX files can't be previewed from a local dev server. Use Download to open it.</p></div>
      ) : (
        <iframe className="resume-frame" title="Resume preview" src={src} />
      )}
    </Modal>
  );
}
