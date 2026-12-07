// Local compatibility patch for the Douluo ZOD loader used by card versions 2.x.
export function advanceDouluoChapterRule(source) {
    const oldRule = 'let cur = pi >= 0 && pi <= last ? pi : g0;';
    if (!source.includes('function locateAct(index, key, prev, hint) {') || source.split(oldRule).length !== 2) {
        return null;
    }
    // g0 is the first act in the latest start-date group. Keep event gates within that group.
    return source.replace(oldRule, 'let cur = pi >= g0 && pi <= last ? pi : g0;');
}

export function patchDouluoZodLoader(loader) {
    const createModule = "    const blob = URL.createObjectURL(new Blob([text, '//# sourceURL=' + url + '\\n'], { type: 'text/javascript' }));";
    const loaded = "    console.info('[斗罗远程] ' + cfg.name + ' ' + ver + ' ← ' + cdn);";
    if (!loader.includes('"file": "zod.js"') || loader.split(createModule).length !== 2 || loader.split(loaded).length !== 2) {
        throw new Error('未找到斗罗 ZOD 的远程脚本加载入口');
    }
    if (loader.includes('const patchedChapterSource =')) return loader;

    return loader.replace(createModule, () => `    const patchedChapterSource = (${advanceDouluoChapterRule.toString()})(text);
    if (patchedChapterSource !== null) {
      text = patchedChapterSource;
    } else {
      console.warn('[斗罗ZOD] 上游选幕逻辑已变化，沿用上游规则');
    }
${createModule}`).replace(loaded, () => `${loaded}
    if (patchedChapterSource !== null) window.frameElement?.setAttribute('data-dl-chapter-patch-version', ver);`);
}
