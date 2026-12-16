# Changelog

All notable changes to this project will be documented in this file. See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## [1.8.0](https://github.com/front-factory/readmore/compare/v1.7.0...v1.8.0) (2026-12-16)

### Features

* expose the mounted button with a button getter ([cd51cfd](https://github.com/front-factory/readmore/commit/cd51cfddbd22e6ef4867a04d3dfb45a5f50f17c5))

### Bug Fixes

* **a11y:** move focus to the button when a collapse hides it ([f523f0f](https://github.com/front-factory/readmore/commit/f523f0fde7df18b314584d8d7adf61253defa702))
* accept elements from another window ([2d97a41](https://github.com/front-factory/readmore/commit/2d97a412c20a086f2a85886e67ed65bd8c741654))
* **css:** print the whole text without the button ([a2f6eb0](https://github.com/front-factory/readmore/commit/a2f6eb00a0af2f3f22ebba462a8e93cd679ff402))
* keep --readmore-full-height up to date while expanded ([bd99b23](https://github.com/front-factory/readmore/commit/bd99b238a857de5195750207a9270c12a48be3d5))
* put the button back next to a moved element ([a2e1180](https://github.com/front-factory/readmore/commit/a2e11809cf1360a93d3dde30fddcb8c71e47aca6))
* release instances whose element left the page without destroy() ([67e0e00](https://github.com/front-factory/readmore/commit/67e0e00765636f2449847bd8a58a679b7f7f6786))
* support elements inside a shadow root ([e6d9d4a](https://github.com/front-factory/readmore/commit/e6d9d4a3269b5fd5233a0bf74746b25e16206c53))

## [1.7.0](https://github.com/front-factory/readmore/compare/v1.6.0...v1.7.0) (2026-11-14)

### Features

* add threshold, function values and cancelable toggle ([f332737](https://github.com/front-factory/readmore/commit/f33273731f0011f1f2f972c355600a51c7b34a12))

## [1.6.0](https://github.com/front-factory/readmore/compare/v1.5.1...v1.6.0) (2026-11-04)

### Features

* add scrollOnCollapse option ([c25f8ee](https://github.com/front-factory/readmore/commit/c25f8ee2465aef3e319363c3cbd88facc888bc22))
* **focus:** expand when focus lands in the hidden text ([b185c42](https://github.com/front-factory/readmore/commit/b185c42f1be4c1a249095a3c87dfcca49c1e8d30))
* **height:** expose full content height as --readmore-full-height ([c8f963d](https://github.com/front-factory/readmore/commit/c8f963d338d0e5bf1f1641e67f3f1aae0d6fcc0e))

## [1.5.1](https://github.com/front-factory/readmore/compare/v1.5.0...v1.5.1) (2026-10-28)

### Bug Fixes

* **core:** resync instances when web fonts finish loading ([270bd74](https://github.com/front-factory/readmore/commit/270bd74ba322f4f55dda77c253cb93cc855e1899))
* **core:** support server-side rendering ([861264c](https://github.com/front-factory/readmore/commit/861264c20cd2a57b27a00be86e9706e556b0c0ad))
* **core:** validate state class options ([0298ea9](https://github.com/front-factory/readmore/commit/0298ea9b2d16cba380183fb887c81a72b47e65b5))

## [1.5.0](https://github.com/front-factory/readmore/compare/v1.4.0...v1.5.0) (2026-10-25)

### Features

* add buttonContainer option for framework-managed buttons ([1421ba7](https://github.com/front-factory/readmore/commit/1421ba7d8c0545be4f8392f86589ddcdc6df4b52))

### Bug Fixes

* **a11y:** keep focus on the element when the button is removed ([1bb7dff](https://github.com/front-factory/readmore/commit/1bb7dff7a44aa798b72d53feb4015a9eea54a1b4))
* accept numeric strings for lines and height ([2eb8132](https://github.com/front-factory/readmore/commit/2eb8132b3d083da7d90ecd44af749fdd6c53aa1e))
* dispatch readmore:toggle even when onToggle throws ([59d56fd](https://github.com/front-factory/readmore/commit/59d56fd8479bfefa251587c97bafd74e8f59f7bc))
* **lint:** disable core no-undef and no-unused-vars for TypeScript ([f1425a4](https://github.com/front-factory/readmore/commit/f1425a45f39f5d99fbb101e410cd3218c8a7d553))
* re-measure the clamp once web fonts are ready ([d2f794d](https://github.com/front-factory/readmore/commit/d2f794d34f7a7be39120ebf02a26f15cecef250c))
* wait for running transitions before refreshing after toggle ([5ed9c58](https://github.com/front-factory/readmore/commit/5ed9c58ea74375e349a1f74d6aca5861d5a7ee35))

## [1.4.0](https://github.com/front-factory/readmore/compare/v1.3.1...v1.4.0) (2026-09-13)

### Features

* accept a force argument in toggle ([586913c](https://github.com/front-factory/readmore/commit/586913ca8e5be2acc37b9202fd707b831cb80a9f))
* accept elements, iterables and a root in ReadMore.init ([31cd461](https://github.com/front-factory/readmore/commit/31cd4610d7aa05806661d2da43235ca698be7ba8))
* add a public refresh method ([2e3720b](https://github.com/front-factory/readmore/commit/2e3720ba9973fcbb454fb09a7d7d02c4b9e673e1))
* add an IIFE build for CDN usage ([6d537a5](https://github.com/front-factory/readmore/commit/6d537a5f5e2664a16ca6844100210ed8674d26a6))
* add an opt-in fade for height mode ([d0bc71c](https://github.com/front-factory/readmore/commit/d0bc71cc52413f4354686183e2dfc77b17bd5df2))
* add moreLabel and lessLabel options ([b14f651](https://github.com/front-factory/readmore/commit/b14f651fb4fa8ef9461db15a733db979782efb0b))
* dispatch a readmore:toggle event and pass the instance to onToggle ([5f8cbf9](https://github.com/front-factory/readmore/commit/5f8cbf98a54423a32be5af5c544605734e8a1da6))

### Bug Fixes

* fall back to defaults for undefined options ([fd1c7d0](https://github.com/front-factory/readmore/commit/fd1c7d07823abcccb3aad45ead43e36ddb768871))
* keep the toggle button during collapse transitions ([44eb144](https://github.com/front-factory/readmore/commit/44eb14494df2df531635ca2e5f33d5e825dc644f))
* make toggle and destroy no-ops once destroyed ([d279ffd](https://github.com/front-factory/readmore/commit/d279ffd62ec74b1f60842e5482916cbc06a05369))
* reject non-integer lines and non-finite height ([bfe19b4](https://github.com/front-factory/readmore/commit/bfe19b426116e7588697750dc1d1fba273142e16))
* remove transient classes after the transition time ([3360f3d](https://github.com/front-factory/readmore/commit/3360f3d54ddeded9c06562f39e962cb882fbfc29))
* reuse existing instances in ReadMore.init ([21cce44](https://github.com/front-factory/readmore/commit/21cce44e36a13bf64b89f8238eef34b8a22262ca))
* skip generated ids already used in the page ([75b43b5](https://github.com/front-factory/readmore/commit/75b43b523adff7e2a4c3388b340376dd19c10443))

### Dependencies

* **deps:** update dependencies and drop node 20 ([48b7526](https://github.com/front-factory/readmore/commit/48b75261c48c79d0acc1b057893819b78e72e0d0))

## [1.3.1](https://github.com/front-factory/readmore/compare/v1.3.0...v1.3.1) (2026-07-26)

### Bug Fixes

* keep css side effects so bundlers do not drop the stylesheet ([1a43c08](https://github.com/front-factory/readmore/commit/1a43c08fc0a83fc6a2bcb7021e08a52dd4b6090e))

## [1.3.0](https://github.com/front-factory/readmore/compare/v1.2.0...v1.3.0) (2026-05-24)

### Features

* add onToggle callback option ([ff217aa](https://github.com/front-factory/readmore/commit/ff217aa9622b9f2abd5f04e947bac6088221c645))
* validate lines and height options ([60b2767](https://github.com/front-factory/readmore/commit/60b276781db59ed765a181b17798c8458df19675))

## [1.2.0](https://github.com/front-factory/readmore/compare/v1.1.1...v1.2.0) (2026-05-09)

### Features

* add aria-expanded and aria-controls on the toggle button ([82644cf](https://github.com/front-factory/readmore/commit/82644cfa6c274914623e5ea58c181a3f4bd88221))
* prevent double init and expose getInstance ([018040b](https://github.com/front-factory/readmore/commit/018040b2ac1430f89c1e5ea9c920c588b88ac138))

## [1.1.1](https://github.com/front-factory/readmore/compare/v1.1.0...v1.1.1) (2026-05-09)

### Bug Fixes

* debounce resize handler and fix transitionend listener leak ([0334ba0](https://github.com/front-factory/readmore/commit/0334ba0acf940c1b8bca1cff99eec62643ea8159))

## [1.1.0](https://github.com/front-factory/readmore/compare/v1.0.2...v1.1.0) (2026-05-08)

### Features

* add height option as pixel-based alternative to lines ([389573a](https://github.com/front-factory/readmore/commit/389573a839e3ca6a21eab957faf27e059d3eff04))
* add transient opening/closing state classes with transition support ([91b4ab2](https://github.com/front-factory/readmore/commit/91b4ab2f0cadc612c8587ac212f1d9ac08f79740))

## [1.0.2](https://github.com/front-factory/readmore/compare/v1.0.1...v1.0.2) (2026-05-08)

### Bug Fixes

* default style path ([d468c7e](https://github.com/front-factory/readmore/commit/d468c7e1cdd5496fc7bd2cf8148fe33ac591a137))

## [1.0.1](https://github.com/front-factory/readmore/compare/v1.0.0...v1.0.1) (2026-05-08)

### Bug Fixes

* correct build command ([21eb3dd](https://github.com/front-factory/readmore/commit/21eb3dd0ebaca6b01f9de35e344c2d5d2133cad6))

## 1.0.0 (2026-05-08)

### Features

* add ReadMore plugin ([d20a011](https://github.com/front-factory/readmore/commit/d20a011658a0759ca85694938d5adaa5a465874c))
