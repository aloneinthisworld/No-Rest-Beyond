import { describe, expect, it } from 'vitest';

const ART_NAME = /^(bg_[a-z0-9]+_[a-z0-9]+\.jpg|(?!bg_)[a-z0-9]+_[a-z0-9]+_[a-z0-9]+\.png)$/;
const SOUND_NAME = /^[a-z0-9]+_[a-z0-9]+_[0-9]{2}\.mp3$/;

// These only list the files. Hidden files such as .gitkeep are left out.
const artFiles = Object.keys(import.meta.glob('../public/art/**/*'));
const soundFiles = Object.keys(import.meta.glob('../public/sound/**/*'));

function badNames(paths: string[], rule: RegExp): string[] {
  return paths.filter((path) => !rule.test(path.split('/').pop()!));
}

describe('asset names', () => {
  it('every picture in public/art is called type_name_state.png, or .jpg for a background', () => {
    expect(badNames(artFiles, ART_NAME)).toEqual([]);
  });

  it('every sound in public/sound is called group_name_number.mp3', () => {
    expect(badNames(soundFiles, SOUND_NAME)).toEqual([]);
  });

  it('accepts the good examples', () => {
    const art = ['hero_rose_usual.png', 'enemy_ashshade_idle.png', 'bg_zone03_a.jpg'];
    expect(badNames(art, ART_NAME)).toEqual([]);
    expect(badNames(['fight_bite_01.mp3'], SOUND_NAME)).toEqual([]);
  });

  it('refuses names that break the rule', () => {
    const art = ['Rose.png', 'hero_rose.png', 'hero_Rose_usual.png', 'hero rose usual.png',
      'hero_rose_usual.jpg', 'bg_zone03_a.png', 'hero_rose_usual_2.png'];
    const sound = ['bite.mp3', 'fight_bite_1.mp3', 'fight_bite_01.wav', 'Fight_bite_01.mp3'];
    expect(badNames(art, ART_NAME)).toEqual(art);
    expect(badNames(sound, SOUND_NAME)).toEqual(sound);
  });
});
