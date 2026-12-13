document.addEventListener('DOMContentLoaded', () => {
    const containers = document.querySelectorAll('.card-container');
    const modal = document.getElementById('modal');
    const modalImg = document.getElementById('modalImg');
    const modalVideo = document.getElementById('modalVideo');

    function openModal(media) {
        if (!modal) return;

        const isVideo = media.tagName === 'VIDEO';
        const fullSrc = media.dataset.src || media.src;
        const el = media.matches('img, video') ? media : media.querySelector('img, video');

        const attrW = parseFloat(el?.getAttribute('width'));
        const attrH = parseFloat(el?.getAttribute('height'));

        const w = attrW || el?.naturalWidth || el?.videoWidth || 16;
        const h = attrH || el?.naturalHeight || el?.videoHeight || 9;
        //console.log(w, h);
        const maxW = window.innerWidth * 0.9;
        const maxH = window.innerHeight * 0.8;
        const scale = Math.min(maxW / w, maxH / h);
        const boxW = `${Math.round(w * scale)}px`;
        const boxH = `${Math.round(h * scale)}px`;

        if (isVideo && modalVideo) {
            if (modalImg) {
                modalImg.style.display = 'none';
                modalImg.style.width = '';
                modalImg.style.height = '';
                modalImg.classList.remove('is-loading');
            }
            const isVideoReady = !media.dataset.src && media.readyState >= 2;
            modalVideo.style.display = 'block';
            modalVideo.poster = media.getAttribute('poster') || '';
            modalVideo.src = fullSrc;

            if (isVideoReady) {
                modalVideo.style.width = '';
                modalVideo.style.height = '';
                modalVideo.classList.remove('is-loading');
                modalVideo.play().catch(() => {});
            } else {
                modalVideo.style.width = boxW;
                modalVideo.style.height = boxH;
                modalVideo.classList.add('is-loading');
                modalVideo.onloadeddata = () => {
                    if (!modal.classList.contains('active')) return;
                    modalVideo.style.width = '';
                    modalVideo.style.height = '';
                    modalVideo.classList.remove('is-loading');
                    modalVideo.play().catch(() => {});
                };
            }
        } else if (modalImg) {
            if (modalVideo) {
                modalVideo.pause();
                modalVideo.style.display = 'none';
                modalVideo.style.width = '';
                modalVideo.style.height = '';
                modalVideo.removeAttribute('poster');
                modalVideo.classList.remove('is-loading');
            }
            
            const isImgReady = !media.dataset.src && !media.src.startsWith('data:image/');
            modalImg.style.display = 'block';
            
            if (isImgReady) {
                modalImg.style.width = '';
                modalImg.style.height = '';
                modalImg.classList.remove('is-loading');
                modalImg.src = fullSrc;
            } else {
                modalImg.style.width = boxW;
                modalImg.style.height = boxH;
                modalImg.src = media.src;
                modalImg.classList.add('is-loading');
                
                const loader = new Image();
                loader.src = fullSrc;
                loader.onload = () => {
                    if (!modal.classList.contains('active')) return;
                    modalImg.src = fullSrc;
                    modalImg.style.width = '';
                    modalImg.style.height = '';
                    modalImg.classList.remove('is-loading');
                };
            }
        }
        modal.classList.add('active');
    }

    function closeModal() {
        if (!modal) return;
        modal.classList.remove('active');
        setTimeout(() => {
            if (!modal.classList.contains('active')) {
                if (modalImg) {
                    modalImg.classList.remove('is-loading')
                    modalImg.style.width = '';
                    modalImg.style.height = '';
                    modalImg.src = '';
                }
                if (modalVideo) {
                    modalVideo.removeAttribute('poster')
                    modalVideo.pause();
                    modalVideo.src = '';
                }
            }
        }, 250);
    }

    if (modal && modalImg) {
        modal.addEventListener('click', closeModal);

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modal.classList.contains('active')) {
                closeModal();
            }
        });
    }

    if (!containers.length) return;

    const mediaObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;

            const media = entry.target;
            const fullSrc = media.dataset.src;

            if (fullSrc) {
                if (media.tagName === 'VIDEO') {
                    media.src = fullSrc;
                    media.load();
                    media.addEventListener('loadeddata', () => {
                        media.classList.remove('lazy-blur');
                        media.removeAttribute('data-src');
                        media.play().catch(() => {});
                    }, { once: true });
                } else {
                    const fullImg = new Image();
                    fullImg.src = fullSrc;
                    fullImg.onload = () => {
                        media.src = fullSrc;
                        media.classList.remove('lazy-blur');
                        media.removeAttribute('data-src');
                        //renderAllMasonry(true);// перерассчет при загрузке медиа
                    };
                }
            }
            observer.unobserve(media);
        });
    }, { rootMargin: '100px' });
    
    const galleries = Array.from(containers).map(container => {
        const cards = Array.from(container.querySelectorAll('.photo-card'));

        cards.forEach(card => {
            const media = card.querySelector('.Image');
            if (!media) return;

            // Запускаем отслеживание ленивой загрузки
            if (media.dataset.src) {
                mediaObserver.observe(media);
            }

            // При клике открываем полноразмерное фото (из data-src, если еще не прогрузилось, или из src)
            card.addEventListener('click', () => {
                openModal(media);
            });
        });

        return {
            element: container,
            cards: cards,
            currentCols: 0
        };
    });

    function renderAllMasonry(force = false) {
        const width = document.documentElement.clientWidth;
        const maxCols = width <= 500 ? 1 : (width <= 1000 ? 2 : 3);

        galleries.forEach(gallery => {
            const totalImages = gallery.cards.length;
            if (!totalImages) return;

            const colsCount = Math.min(maxCols, totalImages);

            if (!force && colsCount === gallery.currentCols) return;
            gallery.currentCols = colsCount;

            gallery.element.innerHTML = '';

            const columns = [];
            const colHeights = new Array(colsCount).fill(0);

            for (let i = 0; i < colsCount; i++) {
                const col = document.createElement('div');
                col.className = 'masonry-col';
                gallery.element.appendChild(col);
                columns.push(col);
            }

            gallery.cards.forEach(card => {
                const media = card.querySelector('.Image');
                let minColIndex = 0;
                for (let i = 1; i < colsCount; i++) {
                    if (colHeights[i] < colHeights[minColIndex]) {
                        minColIndex = i;
                    }
                }

                columns[minColIndex].appendChild(card);
                //console.log("added image "+media.getAttribute("data-src")+" to column "+minColIndex+" with height "+ colHeights[minColIndex])

                const w = Number(media.getAttribute('width')) || img.naturalWidth || 1;
                const h = Number(media.getAttribute('height')) || img.naturalHeight || 1;
                colHeights[minColIndex] += (h/w) + 0.15;
            });
        });
    }

    let masonryQueued = false;

    function scheduleMasonry(force = false) {
        if (masonryQueued) return;
        masonryQueued = true;
        requestAnimationFrame(() => {
            masonryQueued = false;
            renderAllMasonry(force);
        });
    }

    window.addEventListener('resize', () => scheduleMasonry(false));
    scheduleMasonry(true);
});
