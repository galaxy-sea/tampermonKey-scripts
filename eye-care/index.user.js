// ==UserScript==
// @name         Eye Care Background
// @name:zh-CN   护眼背景
// @namespace     https://github.com/galaxy-sea/tampermonKey-scripts
// @version       20261218.181400
// @description Scale page brightness and reduce blue with an SVG color matrix.
// @description:zh-CN 按比例降低网页亮度并削减蓝色，支持独立调整比例和按网站开关。
// @author       ChangJin Wei (魏昌进)
// @license       Apache-2.0
// @match        http://*/*
// @match        https://*/*
// @run-at       document-idle
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @homepageURL   https://github.com/galaxy-sea/tampermonKey-scripts
// @supportURL    https://github.com/galaxy-sea/tampermonKey-scripts/issues
// @downloadURL   https://raw.githubusercontent.com/galaxy-sea/tampermonKey-scripts/main/eye-care/index.user.js
// @updateURL     https://raw.githubusercontent.com/galaxy-sea/tampermonKey-scripts/main/eye-care/index.user.js
// ==/UserScript==

/*
Copyright 2026 ChangJin Wei (魏昌进)

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    https://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
*/

(function () {
  'use strict';

  const BLUE_KEY = 'eye-care-blue-reduction';
  const BRIGHTNESS_KEY = 'eye-care-brightness';
  const SITE_KEY = `eye-care-disabled:${location.hostname}`;
  const DEFAULT_BRIGHTNESS = 0.9;
  const DEFAULT_BLUE_REDUCTION = 0.2;
  let enabled = !GM_getValue(SITE_KEY, false);
  let brightness = Number(GM_getValue(BRIGHTNESS_KEY, DEFAULT_BRIGHTNESS));
  let blueReduction = Number(GM_getValue(BLUE_KEY, DEFAULT_BLUE_REDUCTION));
  if (!Number.isFinite(brightness) || brightness < 0.1 || brightness > 1) brightness = DEFAULT_BRIGHTNESS;
  if (!Number.isFinite(blueReduction) || blueReduction < 0 || blueReduction > 1) blueReduction = DEFAULT_BLUE_REDUCTION;

  const ns = 'http://www.w3.org/2000/svg';
  const id = `userscript-blue-filter-${Math.random().toString(36).slice(2)}`;
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.style.cssText = 'position:absolute!important;width:0!important;height:0!important;pointer-events:none!important;';
  const filter = document.createElementNS(ns, 'filter');
  filter.id = id;
  // 按 sRGB 通道缩放亮度，再额外削减蓝色；透明度保持不变。
  filter.setAttribute('color-interpolation-filters', 'sRGB');
  const matrix = document.createElementNS(ns, 'feColorMatrix');
  matrix.setAttribute('type', 'matrix');
  filter.appendChild(matrix);
  svg.appendChild(filter);
  const style = document.createElement('style');

  function apply() {
    matrix.setAttribute('values', `${brightness} 0 0 0 0  0 ${brightness} 0 0 0  0 0 ${brightness * (1 - blueReduction)} 0 0  0 0 0 1 0`);
    // 白色底板让透明页面的默认白色画布也进入滤镜。
    style.textContent = enabled
      ? `html { filter: url("#${id}") !important; background-color: #fff !important; }`
      : '';
    if (!svg.isConnected) document.documentElement.appendChild(svg);
    if (!style.isConnected) document.documentElement.appendChild(style);
  }

  GM_registerMenuCommand('开启 / 关闭当前网站的亮度与蓝色过滤', () => {
    enabled = !enabled;
    GM_setValue(SITE_KEY, !enabled);
    apply();
  });
  function askPercentage(message, current, minimum) {
    const input = prompt(message, String(Math.round(current * 100)));
    if (input === null) return null;
    const value = Number(input.trim());
    if (!input.trim() || !Number.isFinite(value) || value < minimum || value > 100) {
      alert(`请输入 ${minimum} 至 100 之间的数字`);
      return null;
    }
    return value / 100;
  }

  GM_registerMenuCommand('设置网页亮度（10–100%）', () => {
    const value = askPercentage('保留的网页亮度比例：100 = 原始亮度，90 = 降低 10%', brightness, 10);
    if (value === null) return;
    brightness = value;
    GM_setValue(BRIGHTNESS_KEY, brightness);
    apply();
  });
  GM_registerMenuCommand('设置蓝色削减比例（0–100%）', () => {
    const value = askPercentage('额外削减蓝色的比例：0 = 不削减，100 = 完全移除', blueReduction, 0);
    if (value === null) return;
    blueReduction = value;
    GM_setValue(BLUE_KEY, blueReduction);
    apply();
  });
  GM_registerMenuCommand('恢复默认比例（亮度 90%、蓝色削减 20%）', () => {
    brightness = DEFAULT_BRIGHTNESS;
    blueReduction = DEFAULT_BLUE_REDUCTION;
    GM_setValue(BRIGHTNESS_KEY, brightness);
    GM_setValue(BLUE_KEY, blueReduction);
    apply();
  });

  apply();
  const observer = new MutationObserver(() => {
    if (!svg.isConnected || !style.isConnected) apply();
  });
  observer.observe(document, { childList: true, subtree: true });
})();
