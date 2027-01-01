# Changelog

## [1.8.0](https://github.com/zolangivre/portfolio/compare/v1.7.0...v1.8.0) (2027-01-01)


### Nouveautés

* **admin:** choose how the homepage shows the projects ([f18a093](https://github.com/zolangivre/portfolio/commit/f18a09373f8bf7ef27b3e6da73f740fb960537d7))
* **admin:** choose the order of the homepage sections ([c88a70b](https://github.com/zolangivre/portfolio/commit/c88a70b1382f30b7e3ba65eb23d5af2af7b90c63))
* **admin:** let the settings keep the normal system cursor ([d5b3fee](https://github.com/zolangivre/portfolio/commit/d5b3fee7739d38d6634ae8692f7b8a2477555ef1))
* **media:** write the alt text of images and videos in French and English ([0212be3](https://github.com/zolangivre/portfolio/commit/0212be3b94723434ac198523af096a59ce781b32))
* **projects:** add free links to a project's page ([076346e](https://github.com/zolangivre/portfolio/commit/076346e02b6c47ccac87cfe7752aa13060d4e115))
* **projects:** edit the texts of the projects page in the admin ([2b53e97](https://github.com/zolangivre/portfolio/commit/2b53e97876e156b0dd95cb7aab6d61a031d302d5))
* **scripts:** copy production's content into the local database ([8a9f8c0](https://github.com/zolangivre/portfolio/commit/8a9f8c077562059f91a4878e18043247b06570ed))
* **seo:** make the site readable by AI agents ([4242105](https://github.com/zolangivre/portfolio/commit/424210533c100534e34e02232d3b1d525d1dce4f))
* **ui:** add four colours taken from the projects to the palette ([34e448f](https://github.com/zolangivre/portfolio/commit/34e448f9f0c1c65ba990552d1798beb1b43ce299))
* **ui:** give each project and journal page its own colour ([85957fc](https://github.com/zolangivre/portfolio/commit/85957fce22557906bce5247c7496ccb284229ae7))


### Corrections

* **admin:** generate the SEO title without a second suffix ([ca821c4](https://github.com/zolangivre/portfolio/commit/ca821c4a29dcbf1cb8a7cfe8d25d4801b5ef25b2))
* **api:** let anonymous reads fill in all their references ([ad80f6e](https://github.com/zolangivre/portfolio/commit/ad80f6e5afe35bcc2426586361584c446fcca716))
* **cache:** retry a failed database read once before caching the page ([148fe4d](https://github.com/zolangivre/portfolio/commit/148fe4d403278b33b159e46851f4c2fba4d5fb84))


### Performances

* **ui:** type the project and journal titles from the first paint ([b5ee4d4](https://github.com/zolangivre/portfolio/commit/b5ee4d47d9f559c67b240a661611046dbe4204f1))


### Refactorisation

* **admin:** drop the fields the site never read ([9fe14ee](https://github.com/zolangivre/portfolio/commit/9fe14eeaa491b891ec5cb7767db3ec13186d9227))

## [1.7.0](https://github.com/zolangivre/portfolio/compare/v1.6.0...v1.7.0) (2026-12-29)


### Nouveautés

* **contact:** show availability, city and CV in the contact card ([fb77a0f](https://github.com/zolangivre/portfolio/commit/fb77a0f83544fb763e026fd6b7bcb8601e04b466))
* **experience:** show the products of an experience without a click ([567d6ed](https://github.com/zolangivre/portfolio/commit/567d6ed407c2b99900843c6c095da4a1d9b575f6))
* **journal:** preview three journal entries on the homepage ([7c17d22](https://github.com/zolangivre/portfolio/commit/7c17d226991e2ce9f9e550d0c20894a68fe5aeff))
* **nav:** go back to where the visitor was, with one transition per direction ([9779d4a](https://github.com/zolangivre/portfolio/commit/9779d4a5dbc69f7eaff6489cfd1294e653a91fd3))
* **nav:** put the journal before contact and underline it on its section ([e61e36f](https://github.com/zolangivre/portfolio/commit/e61e36fd41a47e3a7c763c548fd55c7200c3e407))
* **projects:** list every project on /projects, keep the featured ones home ([2f0d7c9](https://github.com/zolangivre/portfolio/commit/2f0d7c9b895525294a5b3f1e47496d416cd1b878))
* **security:** report script policy violations and drop x-powered-by ([52d323b](https://github.com/zolangivre/portfolio/commit/52d323b2b5ea8598ad6dcb649697ab9cc7bbeb26))
* **skills:** let the owner pick how the skills are shown ([fcf20ac](https://github.com/zolangivre/portfolio/commit/fcf20ac964beab0ca6a642475852a5e8de9d482b))
* **skills:** put the main skills first and the rest in chips ([14745b8](https://github.com/zolangivre/portfolio/commit/14745b8c71fb8b829870d6910b1829c92c7d215b))


### Corrections

* **a11y:** translate the lightbox, darken pill text and enlarge touch targets ([71d61d4](https://github.com/zolangivre/portfolio/commit/71d61d4a3a54a6cc6cbfb9a0bd971d9f6282492e))
* **admin:** accept only web addresses in optional links ([7ff5985](https://github.com/zolangivre/portfolio/commit/7ff59852bbda93e831d8374e008ca5c6993d21bf))
* **admin:** put a full address in the password-reset email ([8e79ccd](https://github.com/zolangivre/portfolio/commit/8e79ccd9b61ec5faf89bcf7fd49bdeebec19e5e8))
* **contact:** cap the contact form at 10 messages per 10 minutes ([3818b48](https://github.com/zolangivre/portfolio/commit/3818b4888bdb27d3b4ac30f9a2b9468e502015b7))
* **contact:** dim the send button while a message is on its way ([7978ebb](https://github.com/zolangivre/portfolio/commit/7978ebb5a11872fb7c149184ce6332600fb8eac2))
* **contact:** ease the sending label and the server's error into place ([4b34516](https://github.com/zolangivre/portfolio/commit/4b34516def86a8f6d75511bd2df245019a7d42a2))
* **contact:** keep the fields at 16px on every touch screen ([d6f8c21](https://github.com/zolangivre/portfolio/commit/d6f8c21eeaeb0bb95121cfcc86629792db667153))
* **contact:** keep the submit button in place while a message is sent ([c2a9788](https://github.com/zolangivre/portfolio/commit/c2a97887c61d64e854c2e543aa661a1b81c81c3f))
* **contact:** limit messages per visitor and refuse them when the count fails ([bf31af3](https://github.com/zolangivre/portfolio/commit/bf31af31df869cdce7d1ab55323fed60add7ecfc))
* **contact:** send the notification email after the lock is released ([7f2790f](https://github.com/zolangivre/portfolio/commit/7f2790f00f9ca41d119dbf39d302c320103fd9c6))
* **contact:** show the confirmation as the form leaves ([610f39b](https://github.com/zolangivre/portfolio/commit/610f39b07cca721506042a35311475c651024e3a))
* **contact:** tell visitors apart by their own address behind Cloudflare ([be4d08c](https://github.com/zolangivre/portfolio/commit/be4d08cd8c84d410ded56c4355d9c7ac256c3fc1))
* **deps:** patch cross-spawn, ws, dompurify, glob and minimatch ([7fba9d3](https://github.com/zolangivre/portfolio/commit/7fba9d31bd08bc888427f8659a2d4ddb099bc36f))
* **docker:** publish the local database and site on loopback only ([6600c72](https://github.com/zolangivre/portfolio/commit/6600c724dde459b51d83dd5043567d0fb474f81e))
* **journal:** bring a filtered card back without a pause ([087fa5d](https://github.com/zolangivre/portfolio/commit/087fa5dabadc8e73f3f353ea68b7757c663a025f))
* **migrations:** let the journal migration roll back ([f9e2d28](https://github.com/zolangivre/portfolio/commit/f9e2d280693fa46534c8017c9a1549959c3a4b47))
* **migrations:** rename the foreign key Payload 3.94.1 renames ([5534ac4](https://github.com/zolangivre/portfolio/commit/5534ac476cead88db3d2000b9304686f5e7dd7bf))
* **nav:** keep the phone menu with the finger that is holding it ([b8f6e36](https://github.com/zolangivre/portfolio/commit/b8f6e36388bee9f6ef613fe7dbe69d04aa95f278))
* **nav:** slide the page being left out of the way in Safari ([9858d84](https://github.com/zolangivre/portfolio/commit/9858d84c4cfcaa7dea613b4575283939b6c6b048))
* **nav:** stop the home page from jumping on the way back ([6afb47a](https://github.com/zolangivre/portfolio/commit/6afb47a98715815917f0c4bb3f5b2c968492fea7))
* **resilience:** drop broken media cleanly and stop layout jumps on first paint ([c77e2bd](https://github.com/zolangivre/portfolio/commit/c77e2bd52257f8faa20d1740c689537fb3b0ca52))
* **security-sweep:** open the PR with a token that is still valid ([a26e239](https://github.com/zolangivre/portfolio/commit/a26e239c60ce62ee5605ba2623f9ed9702b2c920))
* **security:** bound path depth and nested filters on anonymous reads ([3b2bf0f](https://github.com/zolangivre/portfolio/commit/3b2bf0fb2678267baa5a926888be53629e7ab3ad))
* **security:** cap how many fields an anonymous read can sort by ([5500af6](https://github.com/zolangivre/portfolio/commit/5500af62eebbd4f36d5fe343744264355c376abd))
* **security:** count every value of an anonymous filter ([4ab077b](https://github.com/zolangivre/portfolio/commit/4ab077b3022ae526e5a2c5c9b76f6354c36e8fd1))
* **security:** enforce the parts of the CSP that no script depends on ([878e83e](https://github.com/zolangivre/portfolio/commit/878e83e834e46a645f38dbf0f1758154ef088421))
* **security:** space out password-reset emails and mark the session cookie Secure ([387af4c](https://github.com/zolangivre/portfolio/commit/387af4c6954465706ecc97462f3196dee2d11fe1))
* **sentry:** stop browser events from asking for the visitor's IP ([ce3845f](https://github.com/zolangivre/portfolio/commit/ce3845fe3a85281f34fbf8c62ff268e5d36e66a3))
* **ui:** answer a tap on the press and leave no hover behind ([cfbc317](https://github.com/zolangivre/portfolio/commit/cfbc317a1b163aef1a953d529fd5d932f111c964))
* **ui:** answer clicks during the theme reveal and page changes ([e7926f0](https://github.com/zolangivre/portfolio/commit/e7926f090c2e0553123cf97a03cce7fb6f8b5d73))
* **ui:** ease the loose shapes back from the edge and land them on their spots ([efb0027](https://github.com/zolangivre/portfolio/commit/efb0027a1c5411f7c5fc5b75cab460c67e943da5))
* **ui:** fade the foot of a folded experience as it opens and closes ([a889919](https://github.com/zolangivre/portfolio/commit/a889919a8c35a742ab24e98872638d62059a36ba))
* **ui:** fit phones in landscape, notch included ([aa98b75](https://github.com/zolangivre/portfolio/commit/aa98b75391ad3bcee898dfc9fbfafb570cef63ef))
* **ui:** give the page back when a language change is stopped ([d34603a](https://github.com/zolangivre/portfolio/commit/d34603a2b858e1b3f381ef1f7680fb01862002fd))
* **ui:** keep long texts to a readable width, with real headings ([e82c810](https://github.com/zolangivre/portfolio/commit/e82c8109cf09c28614708ada365b1b905a3839b0))
* **ui:** keep the scrollbar's room while the menu is open ([731b90b](https://github.com/zolangivre/portfolio/commit/731b90b4f9b163fccd9fc64b7000c61f92857f80))
* **ui:** let the phone menu be caught and reopened while it moves ([ff43ce3](https://github.com/zolangivre/portfolio/commit/ff43ce3debd18075145aa4bf9cf44117a92013f8))
* **ui:** match the browser's bars to the theme the visitor picks ([cd27cdd](https://github.com/zolangivre/portfolio/commit/cd27cdd648f4ca320eb7d8258d111ed080c45c5e))
* **ui:** match the fallback fonts to each weight and letter case ([6194fd8](https://github.com/zolangivre/portfolio/commit/6194fd8450639eca105f2d95939d71aa01013ac0))
* **ui:** open and close a long testimonial without a jump ([f49d663](https://github.com/zolangivre/portfolio/commit/f49d6630b85b0d27324b5db83e22994beae190b2))
* **ui:** reserve the room of covers, mockups and video thumbnails ([76e1c04](https://github.com/zolangivre/portfolio/commit/76e1c0474645ecdd97c8ecd9d2374742e40648a3))
* **ui:** turn the details of an experience around without a jump ([a1fcd6d](https://github.com/zolangivre/portfolio/commit/a1fcd6dc4c8ec5534c46bef8033b866a76ecde20))
* **ui:** turn the gallery photo around from where it is ([1f3053f](https://github.com/zolangivre/portfolio/commit/1f3053f0c381dcd00bb5fab1715390ae341572b5))


### Performances

* **hero:** show the hero at first paint instead of after hydration ([836a982](https://github.com/zolangivre/portfolio/commit/836a982b97d97fd75a8fb1d2ca778d83f407f04a))
* **journal:** send card models to the browser instead of whole entries ([9cd2e67](https://github.com/zolangivre/portfolio/commit/9cd2e674f29e4167867fa8822af73309bf6cfd1e))
* **media:** serve smaller image copies and give videos a poster ([74b7362](https://github.com/zolangivre/portfolio/commit/74b7362ed7c158a67733e7ead4ac561ea511c5e3))


### Refactorisation

* **nav:** save the scroll position with the scroll itself ([df70da6](https://github.com/zolangivre/portfolio/commit/df70da65b8202cbf9f9caec48d6c613dae69f2aa))
* **ui:** keep the language fade when the router writes the address ([ae5683c](https://github.com/zolangivre/portfolio/commit/ae5683ceead84c358c0f73b2fc32830639758ba0))
* **ui:** tell the language change apart from other abandoned loads ([f8caa3d](https://github.com/zolangivre/portfolio/commit/f8caa3da77950e664c7b8d9eb11dc185bb2edb96))


### Retours en arrière

* **ui:** let long texts take the full width again ([7a5ee05](https://github.com/zolangivre/portfolio/commit/7a5ee052f71a9a6b39b821fc9918e0eee7a9dad3))

## [1.6.0](https://github.com/zolangivre/portfolio/compare/v1.5.2...v1.6.0) (2026-11-24)


### Nouveautés

* **footer:** add the email and the profiles to the footer ([0baaa59](https://github.com/zolangivre/portfolio/commit/0baaa591521237acf6c9ce2c091da9a60dba3be7))
* **projects:** bring the live site and GitHub links up to the project title ([b32880e](https://github.com/zolangivre/portfolio/commit/b32880eb0e8f4b4b9ab8c9a5446dd1adedce3718))
* **projects:** give the featured projects the width of the section ([5d2b8a3](https://github.com/zolangivre/portfolio/commit/5d2b8a3d2782a647c7bfee12fb294ac5bde47456))
* **timeline:** fold long descriptions on every screen ([afb003e](https://github.com/zolangivre/portfolio/commit/afb003eef4d9bd19337d4ec62abfa6ea4b29da98))


### Corrections

* **api:** count anonymous query conditions the way Payload reads them ([af7d409](https://github.com/zolangivre/portfolio/commit/af7d409dd1234e9510d915550cae13e5f6c7ae5f))
* **background:** keep the playground shapes off the text ([b0d38ca](https://github.com/zolangivre/portfolio/commit/b0d38ca6b66ee3430b5638f9e0b9f62067118ef1))
* **cards:** stop a fourth line showing under a clamped description ([760572e](https://github.com/zolangivre/portfolio/commit/760572eabe26d41651d200645f8b965b7cbec2df))
* **db:** spell out sslmode=verify-full to stop pg's warning ([084f0cb](https://github.com/zolangivre/portfolio/commit/084f0cb41744b514e82bcd758b5e0d3c39c4132a))
* **hero:** show the buttons before the paragraphs on phones ([0ca2917](https://github.com/zolangivre/portfolio/commit/0ca291753cb577cc71b552bbd6719ec7725ec6d1))
* **security:** close the messages API, bound anonymous reads and per-URL cache entries ([fb54f58](https://github.com/zolangivre/portfolio/commit/fb54f58228014524e455dfd74a5aaa237d27c131))
* **security:** keep messages and accounts out of rich text, harden message create ([bc59d09](https://github.com/zolangivre/portfolio/commit/bc59d0937aeee3c025e86434ad7d5d47eef69f13))
* **security:** security review fixes for the CMS, public API and agent workflows ([88bfad9](https://github.com/zolangivre/portfolio/commit/88bfad9add96260a24f46c3150df915234ab00a1))
* **site:** set inline code in the text's own face ([d29ffbd](https://github.com/zolangivre/portfolio/commit/d29ffbd00f7fc3debaa04253a27580636177f8a9))
* **skills:** stop skill names breaking mid-word ([3b670b8](https://github.com/zolangivre/portfolio/commit/3b670b879be58a6950e20971a27b1953aea5035a))

## [1.5.2](https://github.com/zolangivre/portfolio/compare/v1.5.1...v1.5.2) (2026-11-14)


### Corrections

* **site:** stop bots and cached pages from running functions ([0617ee2](https://github.com/zolangivre/portfolio/commit/0617ee2dd3e77729b2d9f1a97dab72a8b5b47358))

## [1.5.1](https://github.com/zolangivre/portfolio/compare/v1.5.0...v1.5.1) (2026-11-04)


### Corrections

* **deps:** declare vite 8 so plugin-react 6 resolves ([05ab057](https://github.com/zolangivre/portfolio/commit/05ab0572ff55432c97bc5889439c3eb8d368e98b))
* **seo:** give the home a real title and the site one identity ([3e6155e](https://github.com/zolangivre/portfolio/commit/3e6155e2f2a6d8b6f9f1222ab25664e31f84e013))
* **site:** release idle database connections before a function freezes ([ab61f32](https://github.com/zolangivre/portfolio/commit/ab61f321f3f426d7f7f6cd8bb46f3d7dd8bb8457))
* **site:** stop reporting Node warnings as errors ([63351ed](https://github.com/zolangivre/portfolio/commit/63351edb2ddb3b8691d393236b0fedabc56ac83d))

## [1.5.0](https://github.com/zolangivre/portfolio/compare/v1.4.0...v1.5.0) (2026-10-30)


### Nouveautés

* **admin:** export the content as CSV or JSON from the admin lists ([94431e3](https://github.com/zolangivre/portfolio/commit/94431e3dc253719c921ead2416caaf5877aa8018))
* **admin:** export the content as CSV or JSON from the admin lists ([fdb76d6](https://github.com/zolangivre/portfolio/commit/fdb76d692af02adf1bf2ca9f96eb50126acb6019))
* **admin:** folders for media and videos, grouped lists ([af8b289](https://github.com/zolangivre/portfolio/commit/af8b289efd17f478c60d2bb97209e613376b1d6b))
* **admin:** folders for media and videos, grouped lists ([73cea0d](https://github.com/zolangivre/portfolio/commit/73cea0df66ad3c42310adc2bc613bd04fa5ac4aa))
* **admin:** send Payload's emails through Resend ([6e48139](https://github.com/zolangivre/portfolio/commit/6e4813973d25df4adf0ee03384207696cb42e8ad))
* **admin:** send Payload's emails through Resend ([8800676](https://github.com/zolangivre/portfolio/commit/8800676ca737d5fe86f6b7ca18902c9df3215f63))
* **site:** measure real visitors, and watch performance and dead code in CI ([6434d0d](https://github.com/zolangivre/portfolio/commit/6434d0d411ff026f99b949512d6c8e0d057ac8f6))
* **site:** measure real visitors, and watch performance and dead code in CI ([509630f](https://github.com/zolangivre/portfolio/commit/509630f03a3bc63f76efeb80ce2ad2ae17e7ecc7))
* **site:** redirects for old URLs, created on their own when a slug changes ([04446bb](https://github.com/zolangivre/portfolio/commit/04446bb5aa333f11f09c68d65f1a0892c2089463))
* **site:** redirects for old URLs, created on their own when a slug changes ([0275fb3](https://github.com/zolangivre/portfolio/commit/0275fb3217480eecefd7102790e8f253e26392b1))
* **site:** report errors to Sentry, with no visitor data ([49a9607](https://github.com/zolangivre/portfolio/commit/49a96071cc32719b4bcce93027f6552d5ae1fa36))
* **site:** report errors to Sentry, with no visitor data ([d3c18ea](https://github.com/zolangivre/portfolio/commit/d3c18ea21bf167344d4fde7da09cd6a5b9e49380))


### Corrections

* **admin:** neutralize formulas anywhere a spreadsheet can start a cell ([f9fcb1d](https://github.com/zolangivre/portfolio/commit/f9fcb1d7496fa1d3fcbc9e618518f449e564e968))
* **admin:** neutralize formulas behind any padding, quotes included ([d106337](https://github.com/zolangivre/portfolio/commit/d10633795e7a73a8b6cf1401b4f7a9cfbf2da71d))
* **admin:** neutralize formulas in exported messages and close the imports API ([f8e1075](https://github.com/zolangivre/portfolio/commit/f8e10758eab297405c8dbeff1e55f6fe0ab34283))
* **admin:** neutralize formulas in exported messages and close the imports API ([aa8caf5](https://github.com/zolangivre/portfolio/commit/aa8caf5eaad7cea99a54e642ad94e4954829f443))
* **deps:** patch dompurify, vite and the MCP SDK ([e14f4e1](https://github.com/zolangivre/portfolio/commit/e14f4e17c494c766f416e47474b2e3517135f3dd))
* **deps:** patch dompurify, vite and the MCP SDK ([be51bab](https://github.com/zolangivre/portfolio/commit/be51bab2a6aa92bdb0023bb49eee01b26dcc9b8b))
* **seo:** give project and journal pages their own canonical, share cards and structured data ([7efebf2](https://github.com/zolangivre/portfolio/commit/7efebf2f4b8c21f90e0e1a2147b7cbbfcfe85625))
* **seo:** give project and journal pages their own canonical, share cards and structured data ([dd1cdda](https://github.com/zolangivre/portfolio/commit/dd1cdda72e0e5849f7953ecdccda31f72cd12a6c))
* **ui:** keep the old theme under the navbar until the reveal reaches it ([323ec25](https://github.com/zolangivre/portfolio/commit/323ec2553caf336dcebfefba98859ab947f22463))
* **ui:** keep the old theme under the navbar until the reveal reaches it ([bebb92c](https://github.com/zolangivre/portfolio/commit/bebb92c7d3552e7e8c801ef53b650352e0d70a35))

## [1.4.0](https://github.com/zolangivre/portfolio/compare/v1.3.1...v1.4.0) (2026-10-28)


### Nouveautés

* **admin:** dashboard widgets for what needs attention ([983738a](https://github.com/zolangivre/portfolio/commit/983738a42a35ecf1351c6d48c51be19ddb6ceb74))
* **admin:** dashboard widgets for what needs attention ([a44247b](https://github.com/zolangivre/portfolio/commit/a44247b63cfd2193f2789ce657a69cc7cc123983))
* **admin:** drafts, autosave and scheduled publishing on content collections ([36b66f6](https://github.com/zolangivre/portfolio/commit/36b66f6cadea686934b1f052aac7d296d07cc8a7))
* **admin:** drafts, autosave and scheduled publishing on content collections ([43c07e1](https://github.com/zolangivre/portfolio/commit/43c07e167dbf2b63caa9fcf8e523306c635c47fc))
* **admin:** drafts, autosave and scheduled publishing on globals ([c1c0811](https://github.com/zolangivre/portfolio/commit/c1c0811ad00080c08b360e2e47427161a847a244))
* **admin:** drafts, autosave and scheduled publishing on globals ([43b0966](https://github.com/zolangivre/portfolio/commit/43b096656340bc2d6bb2d3ebc1aae38463740294))
* **admin:** let Claude read and edit the content over MCP, as drafts ([f4440f7](https://github.com/zolangivre/portfolio/commit/f4440f7cfd68e950cf3fa77adcbf626976ded85e))
* **admin:** let Claude read and edit the content over MCP, as drafts ([ef7827b](https://github.com/zolangivre/portfolio/commit/ef7827b55de5febdce17b88da916a1c6a342be86))
* **admin:** live preview of drafts on the site ([ceb4ecb](https://github.com/zolangivre/portfolio/commit/ceb4ecb8edebbad3c21552bde79949d49d4642f0))
* **admin:** live preview of drafts on the site ([57845ef](https://github.com/zolangivre/portfolio/commit/57845ef6e39945e149f0ca15d0975595002065ab))
* **admin:** reorder collections by drag and drop ([0770329](https://github.com/zolangivre/portfolio/commit/0770329ccad8610b7a07d9ef44c929d5166fe06b))
* **admin:** reorder collections by drag and drop ([845f021](https://github.com/zolangivre/portfolio/commit/845f021050d34eac06f171b7847cfce7b904c40b))
* **admin:** trash on every content collection ([5db543a](https://github.com/zolangivre/portfolio/commit/5db543af077957f69d4411b405f8f808ce1ed5a9))
* **admin:** trash on every content collection ([5cdbbac](https://github.com/zolangivre/portfolio/commit/5cdbbac95d76261a30747e1f62c602660516a959))


### Corrections

* **admin:** cap the length of text fields that render on the site ([fe55515](https://github.com/zolangivre/portfolio/commit/fe555154c10556945fdc4b53904d4b5cb257c33c))
* **admin:** let the drafts migration clear an old trial's leftovers ([00ced6b](https://github.com/zolangivre/portfolio/commit/00ced6bbb2daffc75ae5a199e88bdea13ad35c2e))
* **admin:** let the drafts migration clear an old trial's leftovers ([1ab1f99](https://github.com/zolangivre/portfolio/commit/1ab1f99a81de95f855cee53fd916894cf9f70ba8))
* **ui:** keep the homepage readable with long, missing or broken content ([55fa29e](https://github.com/zolangivre/portfolio/commit/55fa29e27c00cf3066adc00fbf5e11b442d5783a))
* **ui:** keep the homepage readable with long, missing or broken content ([2b7ac38](https://github.com/zolangivre/portfolio/commit/2b7ac38514377f76ed998e77c116708e37fc6e44))


### Refactorisation

* remove code nothing calls ([b1d6e25](https://github.com/zolangivre/portfolio/commit/b1d6e25e98868e0fc2398689277d4b1362d32d7d))
* remove code nothing calls ([b56fcf3](https://github.com/zolangivre/portfolio/commit/b56fcf381ed378bc5895777af5e50a810e87300d))

## [1.3.1](https://github.com/zolangivre/portfolio/compare/v1.3.0...v1.3.1) (2026-10-20)


### Corrections

* **a11y:** start the logo and language labels with their visible text ([652c41d](https://github.com/zolangivre/portfolio/commit/652c41d247ed7d63554a4b3df3fc3351de06f6c0))
* **deps:** patch vulnerable transitive dependencies ([0e77d04](https://github.com/zolangivre/portfolio/commit/0e77d04209e82acd46e01feecdf456c7eccbc06f))
* **deps:** patch vulnerable transitive dependencies and CI token permissions ([9079898](https://github.com/zolangivre/portfolio/commit/9079898beafcc7eabbb89fa7a6f36404bb1353f5))
* improve navscroll ([9997451](https://github.com/zolangivre/portfolio/commit/9997451b24dd72b41f32aa8bea946d1a8995c578))
* **migrations:** add the _parent_id indexes required by Payload 3.91 ([b8de27d](https://github.com/zolangivre/portfolio/commit/b8de27da3e30dbe5fabfb682e9bd7055b11051c2))

## [1.3.0](https://github.com/zolangivre/portfolio/compare/v1.2.0...v1.3.0) (2026-10-14)


### Nouveautés

* add LogoLink and NavIndicator components for improved navigation ([4bd5379](https://github.com/zolangivre/portfolio/commit/4bd5379fc29ebfcbf5e41539b9d124858e79490b))
* add multiple background styles and settings ([afb14c0](https://github.com/zolangivre/portfolio/commit/afb14c0887f416fe904a9ef129167dee2380f8b1))
* enhance card interactions with press feedback and improved transitions ([31a51fc](https://github.com/zolangivre/portfolio/commit/31a51fc4b09aa833594abf803a78f41369f8b252))
* enhance contact form validation and add project shelf for mobile navigation ([ccb876b](https://github.com/zolangivre/portfolio/commit/ccb876b3f568234314742e7a4b2030a2715358ab))
* enhance MobileNavToggle with drag-to-dismiss functionality and improve animations ([c153ca9](https://github.com/zolangivre/portfolio/commit/c153ca958951f8c35e0904b975aca3dbececb373))
* implement CardTilt for enhanced card interaction and add view transitions for gallery lightbox ([d1a7ed3](https://github.com/zolangivre/portfolio/commit/d1a7ed322ec045557ca9b71f6dfdedf7ffcd0cb6))
* implement swipeable shelf component for mobile navigation and enhance timeline details with foldable descriptions ([6717cf5](https://github.com/zolangivre/portfolio/commit/6717cf5b365c3ef99ac47be65f5cd399a3fc5895))
* implement view transitions for enhanced navigation experience ([1c3d870](https://github.com/zolangivre/portfolio/commit/1c3d870105c06529aedd84ead19a4711eefe3e5e))
* optimize ambient mesh and blob animations for improved performance and responsiveness ([579be6a](https://github.com/zolangivre/portfolio/commit/579be6ac587d22541ccb6e6ba00601d2d35d1b6e))


### Refactorisation

* CSS easing function for better readability and add view transition for media morphing in AdjacentNav component ([f449bec](https://github.com/zolangivre/portfolio/commit/f449becf14c1a443c0e53b1223018102d71ff252))

## [1.2.0](https://github.com/zolangivre/portfolio/compare/v1.1.1...v1.2.0) (2026-10-12)


### Nouveautés

* add availability badge feature to Hero section with migration support ([8a742f9](https://github.com/zolangivre/portfolio/commit/8a742f9851a570c967e872354cf68e91aac7c563))
* implement custom 404 handling and enhance layout for unmatched URLs ([a13c0ca](https://github.com/zolangivre/portfolio/commit/a13c0cab48560f6c4b553ae65e10ca8f186c9861))


### Corrections

* add /plans directory to .gitignore ([73a4ed4](https://github.com/zolangivre/portfolio/commit/73a4ed43f82b9b783e814fc830e41005c8b6d42f))
* add next_cache volume for Turbopack's persistent cache in docker-compose ([4f18c8d](https://github.com/zolangivre/portfolio/commit/4f18c8de4c013d0f97cd6bad2486104559894b37))
* add viewport tinting for mobile browsers and enhance video label accessibility in ProjectDetailPage ([82f832c](https://github.com/zolangivre/portfolio/commit/82f832c5ef4b159b768362cc01db1775baf89353))
* enhance accessibility and performance in various components ([468ba0f](https://github.com/zolangivre/portfolio/commit/468ba0f678b81025ecdfa5777a633ef39fe36c1c))
* enhance accessibility by adding line clamping to descriptions in JournalCard and ProjectCard components ([af00a17](https://github.com/zolangivre/portfolio/commit/af00a178ef079fdad8bff434eb4b627da5e5ed81))
* enhance accessibility by displaying descriptions directly in Education and Experience sections ([716b0f4](https://github.com/zolangivre/portfolio/commit/716b0f4d915d2809903783ac10e734788c674687))
* enhance accessibility in Header, LanguageSwitcher, MobileNavToggle, and ThemeToggle components ([43c62f1](https://github.com/zolangivre/portfolio/commit/43c62f1be00a89d16322578bc1699c075aa7b2c8))
* enhance contact form validation and add localized video labels in dictionary ([831ae28](https://github.com/zolangivre/portfolio/commit/831ae28f43816d8dc185dca698b5dbe7c6f33302))
* enhance touch interactions and layout adjustments in styles.css ([4c728d3](https://github.com/zolangivre/portfolio/commit/4c728d36c3eedf55ce96421db6bed436113fd0c3))
* improve error handling and focus management; update email fallback in ContactSection ([9a55462](https://github.com/zolangivre/portfolio/commit/9a554621bbf641501cf7e2818ec1206720ce2428))
* **tests:** update language switcher link text and adjust aria attributes in tests ([ddf9a69](https://github.com/zolangivre/portfolio/commit/ddf9a694ced3fc48b9661354ccd4527ed8b3df29))
* update motion durations and enhance layout transitions across components ([f6aaf6c](https://github.com/zolangivre/portfolio/commit/f6aaf6ce9ef9c127f12a67f94a1a2e6876e0a0fb))
* update motion durations and enhance layout transitions in RevealGroup ([198abf5](https://github.com/zolangivre/portfolio/commit/198abf52f0cd7e84201cbc36c1ee59874f9f3e91))
* update transition durations for UI elements and enhance motion consistency ([61137cb](https://github.com/zolangivre/portfolio/commit/61137cb4227984f688625d58e8868854f4bbd377))


### Refactorisation

* remove projects archive and related components from the codebase ([033acb4](https://github.com/zolangivre/portfolio/commit/033acb4836c22384af08889e44571e40b30b2311))

## [1.1.1](https://github.com/zolangivre/portfolio/compare/v1.1.0...v1.1.1) (2026-09-30)


### Corrections

* **migrations:** add columns required by Payload 3.90 ([01f92f9](https://github.com/zolangivre/portfolio/commit/01f92f99c41664fdf5566b15e194e4d3aa0c3cd7))

## [1.1.0](https://github.com/zolangivre/portfolio/compare/v1.0.1...v1.1.0) (2026-09-29)


### Nouveautés

* **vercel:** enable deployment for main and staging branches ([89b8475](https://github.com/zolangivre/portfolio/commit/89b8475b3cfb5a4762886ec442beb8258e38c683))

## [1.0.1](https://github.com/zolangivre/portfolio/compare/v1.0.0...v1.0.1) (2026-09-29)


### Corrections

* **ci:** refine job skipping conditions for lint, unit, integration, and e2e tests ([cc0a2bf](https://github.com/zolangivre/portfolio/commit/cc0a2bf0c18db03e8b426315660653e809667fd0))

## 1.0.0 (2026-09-29)


### Nouveautés

* add .codex, .agents, and AGENTS.md to .gitignore ([fa1e748](https://github.com/zolangivre/portfolio/commit/fa1e748d2da5c3d3e9f98d7dc9e709cd1cb38014))
* add a preview for media in payload ([b87ccf9](https://github.com/zolangivre/portfolio/commit/b87ccf9c16e2cc10e6bc2c8b7913d889504bc0af))
* add AdjacentNav component and implement adjacent navigation for journal and project entries ([c9c7276](https://github.com/zolangivre/portfolio/commit/c9c7276b6c0ef1b4b1781e911a87b51535473781))
* add animations and improve performance ([690ec0c](https://github.com/zolangivre/portfolio/commit/690ec0ca0713bc974aa46422a3d8d4e307a10d09))
* add ci ([973ef1d](https://github.com/zolangivre/portfolio/commit/973ef1d93b05e55bb329939db78c885aecb37d5a))
* add ci and add inverse black icon ([de14d3c](https://github.com/zolangivre/portfolio/commit/de14d3c0dcce634b158cde023007d096fb7d4a8e))
* add commit-msg hook for enforcing Conventional Commits format and update dependabot configuration ([2f8378d](https://github.com/zolangivre/portfolio/commit/2f8378d134c70e796393a43e4f9c2675147fd9a6))
* add config vercel blob ([dbad637](https://github.com/zolangivre/portfolio/commit/dbad6379da594b5234283d6b96a64a537a80947b))
* add cover image dark for project and add background for icon in dark mode ([f31a990](https://github.com/zolangivre/portfolio/commit/f31a990418ed3241fe7544d925e39b9496df0c78))
* add hook to revalidate for each updates ([227bfb1](https://github.com/zolangivre/portfolio/commit/227bfb130acc30813b0f7e999d93144e4f875b38))
* add icon.png ([514542b](https://github.com/zolangivre/portfolio/commit/514542b902d28c90a6e2b14b1d86e8a9d163bc29))
* add inverse black color for black icon in dark mode ([76ba327](https://github.com/zolangivre/portfolio/commit/76ba327f6882bb4c7a3df7360fc5f5f8e5f5f3a0))
* add migration for media ([65f3dd2](https://github.com/zolangivre/portfolio/commit/65f3dd25a649d2f1a9d2910a79990a7cbdd92f3e))
* add new field for projects (public or private) ([aec1ff5](https://github.com/zolangivre/portfolio/commit/aec1ff5f99de5f7cafe04208e7ded0c57f2c5277))
* add order for projects, education, experience and journal ([ad34793](https://github.com/zolangivre/portfolio/commit/ad3479373b5ef906f30bb4e1f836daf8420625c0))
* add parameters to unlock file size ([f095271](https://github.com/zolangivre/portfolio/commit/f0952713cf06e771f88c70fc6aad8c1251099307))
* add project mockup functionality with customizable frames and media support ([a1abddc](https://github.com/zolangivre/portfolio/commit/a1abddc7dc287ce4b7ffe4c62e31fd4e0e0efa32))
* add ReadingProgress component to Journal, Home, and ProjectDeta… ([631d09e](https://github.com/zolangivre/portfolio/commit/631d09e987e414177f045385f3d046ec426489fc))
* add ReadingProgress component to Journal, Home, and ProjectDetail pages ([03f1220](https://github.com/zolangivre/portfolio/commit/03f122027598239738be59bb5736a6f8b0450d76))
* add release workflow and configuration for automated versioning ([a9eee5f](https://github.com/zolangivre/portfolio/commit/a9eee5fe27d98cff6611e165d63bf8d8ed9e09b9))
* add rich text for other description and update media gallery and image container ([854aa57](https://github.com/zolangivre/portfolio/commit/854aa57ebace511936cedd87036a2c7913d75878))
* add rich text for others description fields ([a7ee3c2](https://github.com/zolangivre/portfolio/commit/a7ee3c2af71433caf54d05fd715dc2b584ac00e9))
* add rich text for point groups in about section ([118a04f](https://github.com/zolangivre/portfolio/commit/118a04f152fbda5e1373f04ac4efef8327d7ac50))
* add some animations, replace icon and logo ([d842a2b](https://github.com/zolangivre/portfolio/commit/d842a2be72828bb69b12beb87199cdfeabe7cd23))
* add unique suffix to uploaded filenames to prevent URL collisions ([b4490d2](https://github.com/zolangivre/portfolio/commit/b4490d2d8c80f075a7cb8b353d438080aaf7e420))
* add unit and integration tests for various functionalities ([ddcccd0](https://github.com/zolangivre/portfolio/commit/ddcccd0462edcd7781fecd0b1bebddddda28775e))
* add Vercel analytics and icon.png ([a68bbac](https://github.com/zolangivre/portfolio/commit/a68bbacb81492eed94d2a5cfb0067f4a7fc0a955))
* add video in media gallery ([28a68a3](https://github.com/zolangivre/portfolio/commit/28a68a34969910e80380f15e7b5ffc7afd8e1574))
* add video in media gallery ([fed6906](https://github.com/zolangivre/portfolio/commit/fed6906a3cd7432696be308c7fc92d0c2b0c67d5))
* can modify eyebrow for contact and about section ([84e015b](https://github.com/zolangivre/portfolio/commit/84e015bd727bb11ccb009d1c3e24f238360ed8b3))
* custom cursor ([c740e37](https://github.com/zolangivre/portfolio/commit/c740e375d0999c418840fdc9223a495ca281898a))
* custom cursor and changes in nabber ([abca0dc](https://github.com/zolangivre/portfolio/commit/abca0dc2f07f2becdd0600b1bb4971a8f84a770a))
* enhance AdjacentNav and CustomCursor components with dark image support and optimize magnetic hover performance ([37db2a5](https://github.com/zolangivre/portfolio/commit/37db2a5721e84ef31099688d8a1434c2d46c2f34))
* enhance card interactions with improved lift and glow effects across components ([d5f0d3d](https://github.com/zolangivre/portfolio/commit/d5f0d3de2f77e6c6495a265837097e3f62ef3531))
* enhance MediaGallery with aspect ratio handling and optimize lightbox fade animation ([7adb00c](https://github.com/zolangivre/portfolio/commit/7adb00cf0f4b7e6d041c1c29f316cf273d01e307))
* enhance Playwright testing setup with UI mode, HTML report, and video recording for e2e tests ([7183e8c](https://github.com/zolangivre/portfolio/commit/7183e8c44d10e197148e97c92318b4253c1fb99f))
* enhance portfolio features and SEO capabilities ([8901149](https://github.com/zolangivre/portfolio/commit/8901149c725d9db91d1a90040f461c51307b556b))
* implement access control for collections and enhance security headers; enforce input length limits in contact form ([b89a2b0](https://github.com/zolangivre/portfolio/commit/b89a2b004f60ff3a14f0ea97ac8dd7539977ea99))
* implement tag-based cache invalidation and update revalidation intervals across various queries ([a361478](https://github.com/zolangivre/portfolio/commit/a361478094dd90d6dc87fa47651442db399d3ace))
* implement videos collection for screen recordings; update media handling and relations in projects ([9d60bed](https://github.com/zolangivre/portfolio/commit/9d60bedc25016921054e74051a931ff04f6032ec))
* improve images quality (profile image and site logo) ([55e5bee](https://github.com/zolangivre/portfolio/commit/55e5bee3101fd815e856a8cdfb214ebea355c25a))
* improve images quality (profile image and site logo) ([50d7a39](https://github.com/zolangivre/portfolio/commit/50d7a39466a9c52b524468db13fe8ab8efcd7191))
* improve performance ([edd7d2f](https://github.com/zolangivre/portfolio/commit/edd7d2fa8532bf687b5214065c5760dedc49b016))
* improvements ([0e0003a](https://github.com/zolangivre/portfolio/commit/0e0003a7c811d0ed92d1cdf0ea7fa883c818ed93))
* initial commit ([0f4febe](https://github.com/zolangivre/portfolio/commit/0f4febe58e8e7720ed5dbee06900a0ef857f6c29))
* initialize project with lot of features ([34a38ad](https://github.com/zolangivre/portfolio/commit/34a38adfd879b9bc97640843d12da724968bffd7))
* justify text for short description and parameters file size ([93d324c](https://github.com/zolangivre/portfolio/commit/93d324c4f242f8bf401d2e188ee3eb9c8b2dddfe))
* justify text in project details page ([b0b34db](https://github.com/zolangivre/portfolio/commit/b0b34db559958221a01d175f1e01023efb6824c7))
* migrate vercel blob to cloudflare r2 ([1439cdd](https://github.com/zolangivre/portfolio/commit/1439cdd3b481ce9ecb183fe5bf6cbd8df65e0932))
* migrate vercel blob to cloudflare r2 ([4b9b345](https://github.com/zolangivre/portfolio/commit/4b9b3458fd61ae41651ddc7547f84e285b20f14f))
* put timerail to the left ([640b315](https://github.com/zolangivre/portfolio/commit/640b3159ad31b73f1695e0430952d2b7f3d57d18))
* remove ci test ([4fc956d](https://github.com/zolangivre/portfolio/commit/4fc956dcbc8f92364f9750100b28c300b5957a99))
* remove one field in skills ([11382ab](https://github.com/zolangivre/portfolio/commit/11382aba786e78e947f22e220f810302f45f83e4))
* remove one field in skills ([82d7c31](https://github.com/zolangivre/portfolio/commit/82d7c318922dbe38dcd7f37c850bd3db8a785732))
* remove page transition ([eb624bf](https://github.com/zolangivre/portfolio/commit/eb624bf264816f095700ac2b2b776dafb7b23d2d))
* remove thumbnail, hero and card images in media collection and use cloudlare public url for images ([f95d7a6](https://github.com/zolangivre/portfolio/commit/f95d7a6c0497ee45811fba2135b51113f93802a5))
* some changes ([13b3d91](https://github.com/zolangivre/portfolio/commit/13b3d918b0fcabec991b494d9b90423d9e2c55d4))
* some changes ([82d7117](https://github.com/zolangivre/portfolio/commit/82d71177e9bb040254a98faed4766f31399ac028))
* translate admin panel labels and descriptions to French; update section visibility and content configurations accordingly. ([dde0f7e](https://github.com/zolangivre/portfolio/commit/dde0f7e385d2c8890e7c54dea538bfe70c069f1e))
* underligne and color text in navbar ([43b0e77](https://github.com/zolangivre/portfolio/commit/43b0e77ca7d633647ddf316a3da0bdb73271e759))
* update CI configuration, enhance E2E tests, and improve accessibility in components ([93eb3ca](https://github.com/zolangivre/portfolio/commit/93eb3cad1047a451882e320c2b565289dc26e23b))
* update dictionary labels for journal navigation to enhance user experience ([5d6ec84](https://github.com/zolangivre/portfolio/commit/5d6ec848c2aa3b9e5af4af04916c9f5615d44e9f))
* update image container in journal and media gallery ([28dece9](https://github.com/zolangivre/portfolio/commit/28dece9153d950fce244f6a11214cb63ee5a4e9c))
* update logo for login in payload ([36fdb29](https://github.com/zolangivre/portfolio/commit/36fdb2941429e6ee9e51cbaca249e88f592100bc))
* update media collection and add logo for login in cms ([810de58](https://github.com/zolangivre/portfolio/commit/810de584a2d88b90e82aad14b0aa7b96499be52f))
* update R2 storage configuration to handle checksum calculations conditionally for pre-signed PUT requests ([1a8606c](https://github.com/zolangivre/portfolio/commit/1a8606c0de4dc129f7a17934b676f8512caef35a))
* update readme ([34a0ecc](https://github.com/zolangivre/portfolio/commit/34a0eccff68497f9ec48ec6469357008b62709b6))
* update rich text ([ba5772c](https://github.com/zolangivre/portfolio/commit/ba5772ceb58e7153fe9d4497c20dbb5596154d2c))
* update some design and animations ([3700166](https://github.com/zolangivre/portfolio/commit/370016630537fea127b2b9a2b3a78f5e87e64fcd))
* update some design and animations ([f938c30](https://github.com/zolangivre/portfolio/commit/f938c30dde925da6e6874d9f0761807340ea2f20))
* update some design and animations ([59ef059](https://github.com/zolangivre/portfolio/commit/59ef0594a0915efbf8bd5657341e2da361112fd9))
* update text in hero with rich text ([5a544c0](https://github.com/zolangivre/portfolio/commit/5a544c0faf49b9bd958125853c45038432421a57))
* update text in hero with rich text ([56c65bf](https://github.com/zolangivre/portfolio/commit/56c65bf26d41583e348ad8fe42a089bc7adda6bd))
* update time rail / add migration for media / improve animations ([e744066](https://github.com/zolangivre/portfolio/commit/e7440667ae0be1092b722af6c2cd83664cf31479))


### Corrections

* add missing production migrations for about, contact and section… ([3155146](https://github.com/zolangivre/portfolio/commit/31551462ab8ac3457f0c23241c01c1ab4ea564bd))
* add missing production migrations for about, contact and sections-content ([8457aef](https://github.com/zolangivre/portfolio/commit/8457aefd55517ea07d350504a620306aa9e4f7d2))
* adjust overflow property in site-shell to prevent horizontal scroll and update timeline layout for mobile ([c46521f](https://github.com/zolangivre/portfolio/commit/c46521fc6e6d54c3933eb0b9632d483d7909c37e))
* change clientUploads to false for reliable server-side processing ([d12b412](https://github.com/zolangivre/portfolio/commit/d12b4126561ef2228765612335437df8b8430b9b))
* color buttons in lightbox in media gallery ([c79333e](https://github.com/zolangivre/portfolio/commit/c79333e3a6445b2c31d47f345843bc7e4122a14c))
* color buttons in lightbox in media gallery ([51267fc](https://github.com/zolangivre/portfolio/commit/51267fc7c53cec1b8edc54fb2451dec7ecff1f96))
* forgot to remove PageTransition ([257145d](https://github.com/zolangivre/portfolio/commit/257145d10862fe00dd2c7b18af4fb13c410e3ac0))
* improve animations fluidity and rapidity ([a5d3070](https://github.com/zolangivre/portfolio/commit/a5d3070d6371f927e7cec98b74732592967bbdc3))
* justify short description in journal card ([1b81b52](https://github.com/zolangivre/portfolio/commit/1b81b5296ae4948fb19e0ec057445131022185e6))
* make sections_content and about_point_groups migrations idempotent ([e39ab4a](https://github.com/zolangivre/portfolio/commit/e39ab4a48ca77e3b52e1fc742664a90011bbc9ec))
* navbar animations ([473ea90](https://github.com/zolangivre/portfolio/commit/473ea902ec25e996e99669c4a8fb0f6c4a80549b))
* navbar background ([9091c29](https://github.com/zolangivre/portfolio/commit/9091c2954c06e7d02cd2d020c8797807739c5dcf))
* navbar background ([10b15c6](https://github.com/zolangivre/portfolio/commit/10b15c65946c558eb46f75971e9d3c10f6c813a9))
* page animation in first render ([dce42ff](https://github.com/zolangivre/portfolio/commit/dce42ff659f4782169ad09908dcc9652849c0d8e))
* page animation in first render ([8955b99](https://github.com/zolangivre/portfolio/commit/8955b999ff9671c199517bf23a69be6885ddda47))
* remove page transition ([efb0623](https://github.com/zolangivre/portfolio/commit/efb0623eac7f6037bae2b1626889f74eba90712f))
* remove text-justify and fixordered list and unordered list for rich text ([ee43e19](https://github.com/zolangivre/portfolio/commit/ee43e199c4a064212d7f770e070c0629140fc872))
* remove unnecessary text-justify class from description paragraphs in JournalCard and ProjectCard components ([1af83ce](https://github.com/zolangivre/portfolio/commit/1af83ce4387ab7ba86540e16962ca7c28b79781e))
* update image optimization and adjet minimum cache to avoid reach the vercel limits image optimization ([b0cef23](https://github.com/zolangivre/portfolio/commit/b0cef231f9f6926da43b8bc2f2ecb23b49c69d51))
* update image optimization and adjust minimum cache to avoid reach… ([2f36541](https://github.com/zolangivre/portfolio/commit/2f36541f086fba4662279c19cf7860c8d8a0d635))
* update media mime type ([e12f2a9](https://github.com/zolangivre/portfolio/commit/e12f2a98d5e3c0585dda187c5a54c32cb70cadd3))
* update media mime type ([978a019](https://github.com/zolangivre/portfolio/commit/978a0194bba5a7ac39e3630f0dbdc443920cf7e1))


### Refactorisation

* update card components to use new Card and Pill utilities ([168baeb](https://github.com/zolangivre/portfolio/commit/168baebcb3cd193b79ccaa22510088b41afc641b))
