import { Link, useParams } from "react-router-dom";
import Icon from "../components/ui/Icon";
import TipOfTheDay from "../components/TipOfTheDay";
import { EmptyState } from "../components/ui";
import { POSTS } from "../data/posts";
import { formatDate } from "../utils/format";
import { useDocumentTitle } from "../utils/hooks";

export function BlogList() {
  useDocumentTitle("Career blog");
  const [first, ...rest] = POSTS;
  return (
    <div className="container" style={{ padding: "48px 0 24px" }}>
      <div className="section-head"><span className="kicker">Career blog</span><h2>Advice to get you hired.</h2><p>Practical guides on resumes, interviews, salary and using HireLens well.</p></div>
      <div className="split" style={{ marginBottom: 28 }}>
        <Link to={`/blog/${first.slug}`} className="post-card post-feature rise">
          <span className="chip">{first.cat}</span>
          <h3>{first.title}</h3>
          <p>{first.excerpt}</p>
          <span className="faint">{formatDate(first.date)} · {first.read} min read</span>
        </Link>
        <TipOfTheDay />
      </div>
      <div className="job-grid">
        {rest.map((p, i) => (
          <Link key={p.slug} to={`/blog/${p.slug}`} className="post-card rise" style={{ animationDelay: `${i * 0.05}s` }}>
            <span className="chip chip-plain">{p.cat}</span>
            <h3>{p.title}</h3>
            <p>{p.excerpt}</p>
            <span className="faint">{formatDate(p.date)} · {p.read} min read</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function BlogPost() {
  const { slug } = useParams();
  const post = POSTS.find((p) => p.slug === slug);
  useDocumentTitle(post?.title);
  if (!post) return <div className="container" style={{ padding: "70px 0" }}><EmptyState icon="file-text" title="Article not found" action={<Link className="btn btn-primary" to="/blog">Back to the blog</Link>} /></div>;
  const more = POSTS.filter((p) => p.slug !== slug).slice(0, 3);
  return (
    <div className="container" style={{ padding: "36px 0 24px" }}>
      <Link to="/blog" className="btn btn-ghost btn-sm"><Icon name="arrow-left" size={16} />All articles</Link>
      <div className="detail" style={{ marginTop: 14 }}>
        <article className="card article">
          <span className="chip">{post.cat}</span>
          <h1>{post.title}</h1>
          <p className="faint">{formatDate(post.date)} · {post.read} min read</p>
          {post.body.map((p, i) => <p key={i}>{p}</p>)}
          <div className="notice info" style={{ margin: "24px 0 0" }}><Icon name="sparkles" size={20} /><div className="grow">Ready to put this into practice? See how well you fit open roles.</div><Link to="/jobs" className="btn btn-primary btn-sm">Browse jobs</Link></div>
        </article>
        <aside>
          <TipOfTheDay compact />
          <div className="card stack" style={{ gap: 10 }}>
            <h3>More to read</h3>
            {more.map((p) => <Link key={p.slug} to={`/blog/${p.slug}`} style={{ fontWeight: 650 }}>{p.title}</Link>)}
          </div>
        </aside>
      </div>
    </div>
  );
}
