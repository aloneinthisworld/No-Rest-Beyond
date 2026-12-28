import { CODE_TEXTS } from '../data/texts';

/**
 * A real text field over the game, because a phone can only copy from and paste into one.
 * With words it shows them to copy. Without, the player pastes, and use says what is wrong or null when all is well.
 */
export function openCodeBox(plan: { words: string; title?: string } | { use: (words: string) => string | null }): void {
  const box = document.createElement('div');
  box.className = 'code-box';
  const title = document.createElement('p');
  const field = document.createElement('textarea');
  const buttons = document.createElement('div');
  const close = () => {
    box.remove();
    window.removeEventListener('keydown', onKey, true);
  };
  // Before the game hears it, and also when the field is not chosen.
  const onKey = (event: KeyboardEvent) => {
    if (!box.contains(event.target as Node)) event.stopImmediatePropagation();
    if (event.code === 'Escape') close();
  };
  window.addEventListener('keydown', onKey, true);
  const add = (label: string, act: () => void) => {
    const button = document.createElement('button');
    button.textContent = label;
    button.addEventListener('click', act);
    buttons.append(button);
  };

  field.spellcheck = false;
  if ('words' in plan) {
    title.textContent = plan.title ?? CODE_TEXTS.copyLine;
    field.value = plan.words;
    field.readOnly = true;
    add(CODE_TEXTS.copy, async () => {
      field.select();
      try {
        await navigator.clipboard.writeText(plan.words);
      } catch {
        document.execCommand('copy'); // Older phones, and pages opened from a file.
      }
      title.textContent = CODE_TEXTS.copied;
    });
  } else {
    title.textContent = CODE_TEXTS.pasteLine;
    add(CODE_TEXTS.use, () => {
      const mistake = plan.use(field.value);
      if (mistake) title.textContent = mistake;
      else close();
    });
  }
  add(CODE_TEXTS.close, close);

  // The game must not hear what happens in here.
  for (const type of ['keydown', 'keyup', 'pointerdown', 'pointermove', 'pointerup', 'contextmenu']) {
    box.addEventListener(type, (event) => event.stopPropagation());
  }
  box.append(title, field, buttons);
  document.body.append(box);
  if ('words' in plan) field.select();
  else field.focus();
}
