import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { supabase, configured } from './lib';
import './drop.css';

const BUCKET = 'zol-wire-image-bridge';
const MAX_BYTES = 6 * 1024 * 1024;
const MAX_FILES = 5;
const allowed = ['image/jpeg', 'image/png', 'image/webp'];

type Uploaded = { name: string; imageUrl: string; pageUrl: string; note: string };

function App() {
  const params = new URLSearchParams(window.location.search);
  const sharedPath = params.get('file');
  const sharedNote = params.get('note') || '';
  const [files, setFiles] = useState<File[]>([]);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState<Uploaded[]>([]);
  const [copied, setCopied] = useState('');

  const sharedImage = useMemo(() => sharedPath && supabase
    ? supabase.storage.from(BUCKET).getPublicUrl(sharedPath).data.publicUrl
    : '', [sharedPath]);

  function chooseFiles(list: FileList | null) {
    setError('');
    if (!list) return;
    const picked = Array.from(list);
    if (picked.length > MAX_FILES) { setError('يمكنك رفع 5 صور كحد أقصى في المرة الواحدة.'); return; }
    const invalid = picked.find(file => !allowed.includes(file.type) || file.size > MAX_BYTES || file.size === 0);
    if (invalid) { setError('الصيغ المسموحة JPG وPNG وWebP، وحجم كل صورة حتى 6 ميغابايت.'); return; }
    setFiles(picked);
  }

  async function upload() {
    if (!configured || !supabase) { setError('خدمة الصور غير مهيأة حالياً.'); return; }
    if (!files.length) { setError('اختر صورة واحدة على الأقل أولاً.'); return; }
    if (!note.trim()) { setError('اكتب شرحاً مختصراً للصورة حتى أعرف المطلوب منها.'); return; }
    setBusy(true); setError(''); setResults([]);
    const done: Uploaded[] = [];
    try {
      for (const file of files) {
        const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
        const path = 'incoming/' + new Date().toISOString().slice(0, 10) + '/' + crypto.randomUUID() + '.' + ext;
        const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, file, {
          contentType: file.type, cacheControl: '3600', upsert: false
        });
        if (uploadError) throw uploadError;
        const imageUrl = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
        const pageUrl = new URL(window.location.pathname, window.location.origin);
        pageUrl.searchParams.set('file', path);
        pageUrl.searchParams.set('note', note.trim());
        done.push({ name: file.name, imageUrl, pageUrl: pageUrl.toString(), note: note.trim() });
      }
      setResults(done);
      setFiles([]);
      const input = document.getElementById('image-files') as HTMLInputElement | null;
      if (input) input.value = '';
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذر رفع الصورة. حاول مرة أخرى.');
    } finally { setBusy(false); }
  }

  async function copy(value: string) {
    try { await navigator.clipboard.writeText(value); setCopied(value); }
    catch { setCopied(''); setError('تعذر النسخ التلقائي. اضغط مطولاً على الرابط وانسخه.'); }
  }

  if (sharedPath) return <main className="bridge-shell">
    <header className="bridge-brand"><span className="bridge-mark">ZW</span><div><b>جسر الصور</b><small>ZOL WIRE · مشاركة صورة وشرحها</small></div></header>
    <section className="bridge-card shared-card">
      <div className="bridge-kicker">صورة تمت مشاركتها</div>
      {sharedImage ? <img className="shared-image" src={sharedImage} alt="الصورة المرفوعة" /> : <p>تعذر تجهيز رابط الصورة.</p>}
      <h1>شرح الصورة</h1><p className="shared-note">{sharedNote || 'لم يضف المرسل شرحاً.'}</p>
      {sharedImage && <a className="bridge-button" href={sharedImage} target="_blank" rel="noreferrer">فتح الصورة الأصلية</a>}
      <a className="back-link" href={window.location.pathname}>رفع صورة أخرى</a>
    </section>
    <footer>هذه الصفحة لا تحتوي على حسابات أو معرض عام.</footer>
  </main>;

  return <main className="bridge-shell">
    <header className="bridge-brand"><span className="bridge-mark">ZW</span><div><b>جسر الصور</b><small>ZOL WIRE · مساحة تبادل الصور</small></div></header>
    <section className="bridge-card">
      <div className="bridge-kicker">مساحة مباشرة بيننا</div>
      <h1>ارفع الصورة واشرحها</h1>
      <p className="bridge-intro">ارفع صور المخططات أو الفيش أو التوصيلات، واكتب لي ما الذي تريدني أن أراجعه. بعد الرفع ستحصل على رابط ترسله لي هنا.</p>
      <label className="field-label" htmlFor="image-files">الصور</label>
      <label className="file-drop" htmlFor="image-files">
        <span className="upload-icon">＋</span><b>اضغط لاختيار الصور</b><small>JPG أو PNG أو WebP · حتى 5 صور · 6MB للصورة</small>
        {files.length > 0 && <strong className="file-count">تم اختيار {files.length} صورة</strong>}
      </label>
      <input id="image-files" className="file-input" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e => chooseFiles(e.target.files)} />
      {files.length > 0 && <ul className="selected-files">{files.map((file, i) => <li key={i}>{file.name}<span>{(file.size / 1024 / 1024).toFixed(2)} MB</span></li>)}</ul>}
      <label className="field-label" htmlFor="image-note">شرح الصورة</label>
      <textarea id="image-note" value={note} onChange={e => setNote(e.target.value)} maxLength={1500} placeholder="مثلاً: تويوتا كورولا 2013، محرك 1.8، أريد تحديد أطراف فيشة السويتش وألوان الأسلاك..." />
      <div className="note-foot">{note.length}/1500</div>
      {error && <div className="bridge-error">{error}</div>}
      <button className="bridge-button upload-button" onClick={upload} disabled={busy || !files.length}>{busy ? 'جارٍ رفع الصور...' : 'رفع الصور وإنشاء الروابط'}</button>
      {results.length > 0 && <section className="result-section">
        <h2>تم رفع الصور بنجاح</h2>
        <p>أرسل لي رابط صفحة الصورة. والرابط المباشر يفتح ملف الصورة نفسه.</p>
        {results.map((item, i) => <article className="result-item" key={item.imageUrl}>
          <img src={item.imageUrl} alt={item.name} />
          <b>{item.name}</b>
          <label>رابط الصفحة مع الشرح</label>
          <div className="copy-row"><input readOnly value={item.pageUrl} onFocus={e => e.currentTarget.select()} /><button onClick={() => copy(item.pageUrl)}>{copied === item.pageUrl ? 'تم النسخ' : 'نسخ'}</button></div>
          <label>الرابط المباشر للصورة</label>
          <div className="copy-row"><input readOnly value={item.imageUrl} onFocus={e => e.currentTarget.select()} /><button onClick={() => copy(item.imageUrl)}>{copied === item.imageUrl ? 'تم النسخ' : 'نسخ'}</button></div>
        </article>)}
      </section>}
    </section>
    <footer>لا يوجد تسجيل حساب. لا توجد قائمة صور عامة؛ الصور تُفتح لمن يملك رابطها فقط.</footer>
  </main>;
}

createRoot(document.getElementById('root')!).render(<App />);
