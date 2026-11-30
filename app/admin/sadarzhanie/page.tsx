import { saveAboutPhoto, saveContent } from '@/app/admin/actions';
import { ActionForm, Submit } from '@/components/Forms';
import { CONTENT_DEFAULTS, getContent, type ContentKey } from '@/lib/content';

export const metadata = { title: 'Съдържание' };

export default async function Sadarzhanie() {
  const c = await getContent();
  return (
    <>
      <h1>Съдържание</h1>
      <p style={{ marginBottom: 24 }}>Всеки текст на сайта. Ако изтриеш промяната си и запазиш текста по подразбиране, се връща оригиналният.</p>
      <h2>Снимка „За мен“</h2>
      <ActionForm action={saveAboutPhoto} className="form box">
        {c.about_photo && <img src={c.about_photo} alt="Текущата снимка" style={{ width: 160, borderRadius: 20, border: '1.5px solid #000' }} />}
        <input type="hidden" name="folder" value="about" />
        <label>Снимка (JPG, PNG или WEBP, до 4 MB)<input type="file" name="file" accept="image/jpeg,image/png,image/webp" required /></label>
        <Submit>Качи снимката</Submit>
      </ActionForm>
      <h2>Текстове</h2>
      <div className="rows">
        {(Object.keys(CONTENT_DEFAULTS) as ContentKey[]).filter((k) => k !== 'about_photo').map((key) => {
          const d = CONTENT_DEFAULTS[key];
          const long = d.value.length > 70 || key.startsWith('page_') || key === 'about_full';
          return (
            <ActionForm key={key} action={saveContent} className="edit-row">
              <input type="hidden" name="key" value={key} />
              <label>{d.label}{c[key] !== d.value && <span className="tag" style={{ justifySelf: 'start' }}>променен</span>}
                {long ? <textarea name="value" defaultValue={c[key]} rows={key === 'about_full' ? 10 : 3} /> : <input name="value" defaultValue={c[key]} />}
              </label>
              <Submit className="btn s">Запази</Submit>
            </ActionForm>
          );
        })}
      </div>
    </>
  );
}
