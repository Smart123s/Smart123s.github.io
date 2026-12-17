(function() {
  function safeGetStorage(key) {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function safeSetStorage(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {}
  }

  // Replace no-js class with js
  document.documentElement.classList.remove('no-js');
  document.documentElement.classList.add('js');

  // Set document language immediately based on the page's declared lang attribute
  var pageLang = (document.documentElement.getAttribute('lang') || 'en').toLowerCase().startsWith('hu') ? 'hu' : 'en';
  document.documentElement.lang = pageLang;

  function applyLanguage(lang) {
    document.querySelectorAll('.lang-btn').forEach(function(btn) {
      var target = btn.getAttribute('data-lang-target');
      if (!target) {
        var text = (btn.innerText || btn.textContent || '').trim().toLowerCase();
        if (text === 'en' || text === 'hu') {
          target = text;
        }
      }
      var active = target === lang;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    document.querySelectorAll('.role-rotator').forEach(function(rotator) {
      var activeWord = rotator.querySelector('.role-rotator-word.is-active');
      if (activeWord) {
        var activeText = (activeWord.innerText || activeWord.textContent || '').trim();
        if (activeText) {
          rotator.setAttribute('aria-label', activeText);
        }
      }
    });

    updateRotatorWidth(true);
  }

  var currentRoleIndex = 0;
  var isSwapping = false;
  var hasInteracted = false;
  var wiggleFallbackTimer = null;

  function stopHandleWiggle() {
    hasInteracted = true;
    if (wiggleFallbackTimer) {
      clearTimeout(wiggleFallbackTimer);
      wiggleFallbackTimer = null;
    }
    var handle = document.querySelector('.avatar-handle');
    if (handle) {
      handle.classList.remove('is-wiggling');
    }
  }

  function triggerHandleWiggle() {
    if (hasInteracted) return;
    var prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    var handle = document.querySelector('.avatar-handle');
    if (handle) {
      handle.classList.add('is-wiggling');
      var removeWiggle = function() {
        handle.classList.remove('is-wiggling');
        handle.removeEventListener('animationend', removeWiggle);
      };
      handle.addEventListener('animationend', removeWiggle);
      wiggleFallbackTimer = setTimeout(function() {
        handle.classList.remove('is-wiggling');
      }, 25000);
    }
  }

  function startScrollBounce() {
    var scrollArrow = document.querySelector('.scroll-arrow');
    if (scrollArrow && !scrollArrow.classList.contains('is-bouncing')) {
      scrollArrow.classList.add('is-bouncing');
    }
  }

  function copyTextToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function(resolve, reject) {
      try {
        var textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.select();
        var success = document.execCommand('copy');
        document.body.removeChild(textarea);
        if (success) {
          resolve();
        } else {
          reject(new Error('execCommand copy failed'));
        }
      } catch (err) {
        reject(err);
      }
    });
  }

  function updateRotatorWidth(immediate) {
    document.querySelectorAll('.role-rotator').forEach(function(rotator) {
      var words = rotator.querySelectorAll('.role-rotator-word');
      var activeWord = words[currentRoleIndex] || words[0];
      if (activeWord) {
        var width = Math.ceil(activeWord.offsetWidth) + 1;
        if (width > 1) {
          if (immediate) {
            var prevTransition = rotator.style.transition;
            rotator.style.transition = 'none';
            rotator.style.width = width + 'px';
            rotator.offsetHeight;
            rotator.style.transition = prevTransition;
          } else {
            rotator.style.width = width + 'px';
          }
        }
      }
    });
  }

  function setRoleIndex(nextIndex, animate) {
    document.querySelectorAll('.role-rotator').forEach(function(rotator) {
      var words = rotator.querySelectorAll('.role-rotator-word');
      if (words.length < 2) return;

      var oldWord = words[currentRoleIndex];
      var newWord = words[nextIndex];

      if (!animate) {
        words.forEach(function(w, idx) {
          var isActive = idx === nextIndex;
          w.classList.toggle('is-active', isActive);
          w.classList.remove('is-prev');
          w.setAttribute('aria-hidden', isActive ? 'false' : 'true');
          if (isActive) {
            var activeText = (w.innerText || w.textContent || '').trim();
            if (activeText) {
              rotator.setAttribute('aria-label', activeText);
            }
          }
        });
        return;
      }

      if (oldWord) {
        oldWord.classList.remove('is-active');
        oldWord.classList.add('is-prev');
        oldWord.setAttribute('aria-hidden', 'true');
        setTimeout(function() {
          oldWord.classList.remove('is-prev');
        }, 650);
      }

      if (newWord) {
        newWord.classList.remove('is-prev');
        newWord.classList.add('is-active');
        newWord.setAttribute('aria-hidden', 'false');
        var newText = (newWord.innerText || newWord.textContent || '').trim();
        if (newText) {
          rotator.setAttribute('aria-label', newText);
        }
      }
    });

    currentRoleIndex = nextIndex;
    updateRotatorWidth(false);
  }

  function swapAvatarAndRole() {
    if (isSwapping) return;
    isSwapping = true;

    var avatarBtn = document.querySelector('.profile-avatar');
    if (!avatarBtn) {
      isSwapping = false;
      return;
    }

    var currentActive = avatarBtn.getAttribute('data-active') || 'real';
    var nextActive = currentActive === 'real' ? 'mc' : 'real';
    var nextRoleIndex = nextActive === 'real' ? 0 : 1;

    avatarBtn.classList.add('is-animating');
    var handle = avatarBtn.querySelector('.avatar-handle');
    if (handle) {
      handle.classList.remove('is-wiggling');
    }

    setTimeout(function() {
      avatarBtn.setAttribute('data-active', nextActive);
    }, 150);

    // Start text roll animation right after the image animation settles
    setTimeout(function() {
      avatarBtn.classList.remove('is-animating');
      setRoleIndex(nextRoleIndex, true);
    }, 400);

    setTimeout(function() {
      isSwapping = false;
    }, 850);
  }

  function init() {
    applyLanguage(document.documentElement.lang || 'en');

    var canHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var avatarBtn = document.querySelector('.profile-avatar');
    if (avatarBtn) {
      if (canHover) {
        avatarBtn.addEventListener('mouseenter', stopHandleWiggle);
      }
      avatarBtn.addEventListener('focus', stopHandleWiggle);
      avatarBtn.addEventListener('click', function(e) {
        e.preventDefault();
        stopHandleWiggle();
        swapAvatarAndRole();
      });
    }

    document.querySelectorAll('.role-rotator').forEach(function(rotator) {
      if (canHover) {
        rotator.addEventListener('mouseenter', stopHandleWiggle);
      }
      rotator.addEventListener('click', function(e) {
        e.preventDefault();
        stopHandleWiggle();
        swapAvatarAndRole();
      });
      rotator.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          stopHandleWiggle();
          swapAvatarAndRole();
        }
      });
    });

    // Subtle handle wiggle hint at load (repeats 6 times) if hero avatar exists
    if (document.querySelector('.avatar-handle')) {
      setTimeout(triggerHandleWiggle, 1400);
    }

    // Scroll arrow bouncing starts after 3s if scroll arrow exists
    if (document.querySelector('.scroll-arrow')) {
      setTimeout(startScrollBounce, 3000);
    }

    window.addEventListener('resize', function() {
      updateRotatorWidth(true);
    });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function() {
        updateRotatorWidth(true);
      });
    }

    document.querySelectorAll('.lang-btn').forEach(function(btn) {
      btn.addEventListener('click', function() {
        var targetLang = this.getAttribute('data-lang-target');
        if (targetLang) {
          safeSetStorage('lang', targetLang);
        }
      });
    });

    document.querySelectorAll('.code-copy-btn').forEach(function(btn) {
      btn.addEventListener('click', function() {
        var targetSelector = btn.getAttribute('data-clipboard-target');
        var targetEl = targetSelector ? document.querySelector(targetSelector) : null;
        if (!targetEl) return;
        var text = (targetEl.innerText || targetEl.textContent || '').trim();
        copyTextToClipboard(text).then(function() {
          btn.classList.add('is-copied');
          var isHu = document.documentElement.lang === 'hu';
          btn.setAttribute('aria-label', isHu ? 'Másolva a vágólapra' : 'Copied to clipboard');
          if (btn._copyTimeout) clearTimeout(btn._copyTimeout);
          btn._copyTimeout = setTimeout(function() {
            btn.classList.remove('is-copied');
            var currentIsHu = document.documentElement.lang === 'hu';
            btn.setAttribute('aria-label', currentIsHu ? 'Kód másolása a vágólapra' : 'Copy code to clipboard');
          }, 2000);
        }).catch(function(err) {
          console.error('Failed to copy text: ', err);
        });
      });
    });

    initStickyNav();
  }

  function initStickyNav() {
    var nav = document.querySelector('.sticky-nav');
    if (!nav) return;

    var navLinks = nav.querySelectorAll('.nav-chip[href^="#"]');
    var sections = Array.prototype.slice.call(document.querySelectorAll('.section[id]'));
    if (!sections.length) return;

    var linkMap = {};
    navLinks.forEach(function(link) {
      var href = link.getAttribute('href');
      if (href && href.length > 1) {
        var id = href.substring(1);
        if (id !== 'top') {
          linkMap[id] = link;
        }
      }
    });

    var navInner = nav.querySelector('.sticky-nav-inner');

    function scrollActiveChipIntoView(activeChip) {
      if (!navInner) return;
      if (navInner.scrollWidth <= navInner.clientWidth + 1) return;

      var navRect = navInner.getBoundingClientRect();
      var chipRect = activeChip.getBoundingClientRect();
      var chipLeft = (chipRect.left - navRect.left) + navInner.scrollLeft;
      var chipWidth = chipRect.width;
      var scrollLeft = navInner.scrollLeft;
      var clientWidth = navInner.clientWidth;

      if (chipLeft < (scrollLeft + 30) || (chipLeft + chipWidth) > (scrollLeft + clientWidth - 30)) {
        var maxScroll = navInner.scrollWidth - clientWidth;
        var targetScroll = Math.max(0, Math.min(maxScroll, chipLeft - (clientWidth / 2) + (chipWidth / 2)));
        var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        navInner.scrollTo({ left: targetScroll, behavior: prefersReduced ? 'auto' : 'smooth' });
      }
    }

    function updateActiveLink() {
      var scrollY = window.scrollY || window.pageYOffset;
      var hero = document.querySelector('.profile-hero');
      var heroBottom = hero ? (hero.offsetTop + hero.offsetHeight - 120) : 300;

      if (scrollY < heroBottom) {
        navLinks.forEach(function(l) { l.classList.remove('is-active'); });
        if (navInner && navInner.scrollLeft > 0) {
          var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          navInner.scrollTo({ left: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
        }
        return;
      }

      var docHeight = document.documentElement.scrollHeight;
      var winHeight = window.innerHeight;
      if ((scrollY + winHeight) >= (docHeight - 60)) {
        navLinks.forEach(function(l) { l.classList.remove('is-active'); });
        var lastSection = sections[sections.length - 1];
        if (lastSection && linkMap[lastSection.id]) {
          linkMap[lastSection.id].classList.add('is-active');
          scrollActiveChipIntoView(linkMap[lastSection.id]);
        }
        return;
      }

      var currentSection = null;
      for (var i = 0; i < sections.length; i++) {
        var rect = sections[i].getBoundingClientRect();
        if (rect.top <= 140) {
          currentSection = sections[i];
        } else {
          break;
        }
      }

      if (currentSection && linkMap[currentSection.id]) {
        var targetLink = linkMap[currentSection.id];
        if (!targetLink.classList.contains('is-active')) {
          navLinks.forEach(function(l) { l.classList.remove('is-active'); });
          targetLink.classList.add('is-active');
          scrollActiveChipIntoView(targetLink);
        }
      } else {
        navLinks.forEach(function(l) { l.classList.remove('is-active'); });
      }
    }

    var ticking = false;
    window.addEventListener('scroll', function() {
      if (!ticking) {
        window.requestAnimationFrame(function() {
          updateActiveLink();
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });

    updateActiveLink();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
