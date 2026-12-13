document.addEventListener('DOMContentLoaded', () => {
    const containers = document.querySelectorAll('.card-container');
    const modal = document.getElementById('modal');
    const modalImg = document.getElementById('modalImg');
    const modalVideo = document.getElementById('modalVideo');

    function openModal(src, isVideo = false) {
        if (!modal) return;

        if (isVideo && modalVideo) {
            modalImg.style.display = 'none';
            modalVideo.style.display = 'block';
            modalVideo.src = src;
            modalVideo.play().catch(() => {});
        } else if (modalImg) {
            if (modalVideo) {
                modalVideo.pause();
                modalVideo.style.display = 'none';
            }
            modalImg.style.display = 'block';
            modalImg.src = src;
        }
        modal.classList.add('active');
    }

    function closeModal() {
        if (!modal) return;
        modal.classList.remove('active');
        setTimeout(() => {
            if (!modal.classList.contains('active')) {
                if (modalImg) modalImg.src = '';
                if (modalVideo) {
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
                        media.play().catch(() => {}); // запускаем воспроизведение
                        renderAllMasonry(true);// перерассчет при загрузке медиа
                    }, { once: true });
                } else {
                    const fullImg = new Image();
                    fullImg.src = fullSrc;
                    fullImg.onload = () => {
                        media.src = fullSrc;
                        media.classList.remove('lazy-blur');
                        renderAllMasonry(true);// перерассчет при загрузке медиа
                    };
                }
                media.removeAttribute('data-src');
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
                const isVideo = media.tagName === 'VIDEO';
                openModal(media.dataset.src || media.src, isVideo);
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
