/**
 * MEHER HANDLOOM — Customer Membership Module
 * Handles membership.html, My Account Membership section, and Checkout member recognition.
 */

'use strict';

const MeherMembership = {
  async getPlans() {
    if (typeof MeherAPI === 'undefined') return [];
    const res = MeherAPI.membership?.plans
      ? await MeherAPI.membership.plans()
      : await MeherAPI.get('/api/membership/plans');
    if (res.ok && res.data?.success) {
      return res.data.data?.plans || [];
    }
    return [];
  },

  async getMyMembership() {
    if (typeof MeherAPI === 'undefined') {
      return { ok: false, status: 0, isMember: false, membership: null, message: 'API client unavailable.' };
    }
    const res = MeherAPI.membership?.me
      ? await MeherAPI.membership.me()
      : await MeherAPI.get('/api/membership/me');
    if (res.ok && res.data?.success) {
      return {
        ok: true,
        status: res.status,
        isMember: Boolean(res.data.data?.is_member),
        membership: res.data.data?.membership || null,
        benefits: res.data.data?.benefits || [],
      };
    }
    return {
      ok: false,
      status: res.status,
      isMember: false,
      membership: null,
      message: res.data?.message || '',
    };
  },

  async joinMembership(body = {}) {
    if (typeof MeherAPI === 'undefined') {
      return { ok: false, status: 0, data: { success: false, message: 'API client unavailable.' } };
    }
    return MeherAPI.membership?.join
      ? await MeherAPI.membership.join(body)
      : await MeherAPI.post('/api/membership/join', body);
  },

  async updateBirthday(dateOfBirth) {
    if (typeof MeherAPI === 'undefined') {
      return { ok: false, status: 0, data: { success: false, message: 'API client unavailable.' } };
    }
    const body = { date_of_birth: dateOfBirth };
    return MeherAPI.membership?.updateBirthday
      ? await MeherAPI.membership.updateBirthday(body)
      : await MeherAPI.request('PUT', '/api/membership/birthday', body);
  },

  formatJoinDate(dt) {
    if (!dt) return '—';
    const str = String(dt).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
      const [y, m, d] = str.split('-').map(Number);
      const localDate = new Date(y, m - 1, d);
      if (!isNaN(localDate.getTime())) {
        return localDate.toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' });
      }
    }
    const d = new Date(str);
    if (isNaN(d.getTime())) return str;
    return d.toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' });
  },

  /* ---- DEDICATED MEMBERSHIP PAGE ---- */
  async initPage() {
    const enrollBox = document.getElementById('membershipEnrollContainer');
    if (!enrollBox) return;

    const plans = await this.getPlans();
    const freePlan = plans[0] || null;
    if (freePlan) {
      const titleEl = document.getElementById('planCardTitle');
      const descEl  = document.getElementById('planCardDesc');
      if (titleEl) titleEl.textContent = freePlan.plan_name;
      if (descEl)  descEl.textContent  = freePlan.description;

      const benefitsGrid = document.getElementById('membershipBenefitsGrid');
      if (benefitsGrid && Array.isArray(freePlan.benefits) && freePlan.benefits.length) {
        benefitsGrid.innerHTML = freePlan.benefits.map(b => `
          <div class="col-12 col-sm-6 col-lg-3">
            <div class="membership-benefit-card">
              <div class="membership-benefit-icon"><i class="bi ${b.icon || 'bi-stars'}"></i></div>
              <h3 style="font-family:var(--font-heading);font-size:1.15rem;font-weight:700;margin-bottom:0.45rem;">${b.title}</h3>
              <p class="mb-0" style="font-size:0.9rem;color:var(--color-text-muted);line-height:1.6;">${b.description}</p>
            </div>
          </div>
        `).join('');
      }
    }

    enrollBox.innerHTML = `
      <div class="d-flex align-items-center justify-content-center gap-2 py-3" style="color:var(--color-text-muted);">
        <span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
        <span>Checking your membership status…</span>
      </div>`;

    const status = await this.getMyMembership();

    // Unauthenticated customer -> Show Login / Register CTA
    if (!status.ok && status.status === 401) {
      enrollBox.innerHTML = `
        <div class="text-center">
          <h3 style="font-family:var(--font-heading);font-size:1.45rem;font-weight:700;margin-bottom:0.5rem;">
            Sign In to Activate Your Free Membership
          </h3>
          <p style="color:var(--color-text-muted);font-size:0.92rem;max-width:460px;margin:0 auto 1.35rem;">
            Create a free Meher Handloom account or sign in to receive your unique Lifetime Membership ID immediately.
          </p>
          <div class="d-flex justify-content-center gap-3 flex-wrap">
            <a href="login.html?redirect=membership.html" class="btn btn-primary">
              <i class="bi bi-box-arrow-in-right"></i> Sign In to Join
            </a>
            <a href="register.html?redirect=membership.html" class="btn btn-outline">
              <i class="bi bi-person-plus"></i> Create Account
            </a>
          </div>
        </div>`;
      return;
    }

    if (!status.ok) {
      enrollBox.innerHTML = `
        <div class="alert alert-danger mb-0 text-center">
          <div class="mb-2">${status.message || 'Unable to verify membership status right now.'}</div>
          <button type="button" class="btn btn-sm btn-outline-danger" id="membershipRetryBtn">
            <i class="bi bi-arrow-clockwise"></i> Retry
          </button>
        </div>`;
      document.getElementById('membershipRetryBtn')?.addEventListener('click', () => this.initPage());
      return;
    }

    // Already an active member -> Show Membership Pass
    if (status.isMember && status.membership) {
      this._renderActivePass(enrollBox, status.membership);
      return;
    }

    // Logged in, not yet a member -> Show Join Membership form
    enrollBox.innerHTML = `
      <form id="joinMembershipForm" class="mx-auto" style="max-width:480px;">
        <div class="text-center mb-3">
          <span class="badge bg-success-subtle text-success border border-success-subtle px-3 py-2 mb-2">
            Free Lifetime Membership &bull; ₹0
          </span>
          <h3 style="font-family:var(--font-heading);font-size:1.45rem;font-weight:700;margin-bottom:0.35rem;">
            Activate Your Meher Membership
          </h3>
          <p style="color:var(--color-text-muted);font-size:0.9rem;margin-bottom:0;">
            One click generates your personal Membership ID and unlocks all lifetime privileges.
          </p>
        </div>

        <div class="mb-3 text-start">
          <label for="memberDobInput" class="form-label" style="font-size:0.88rem;font-weight:600;">
            Date of Birth <span style="color:var(--color-text-muted);font-weight:400;">(Optional — for birthday benefits)</span>
          </label>
          <input type="date" class="form-control" id="memberDobInput" name="date_of_birth"
            max="${new Date().toISOString().split('T')[0]}">
        </div>

        <div id="joinMembershipFeedback" class="mb-3" style="display:none;"></div>

        <button type="submit" id="joinMembershipBtn" class="btn btn-primary btn-lg w-100">
          <i class="bi bi-award"></i> Join Membership — Free
        </button>
      </form>`;

    document.getElementById('joinMembershipForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('joinMembershipBtn');
      const fb  = document.getElementById('joinMembershipFeedback');
      const dob = document.getElementById('memberDobInput')?.value.trim() || '';

      if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Activating Membership…';
      }
      if (fb) fb.style.display = 'none';

      const res = await this.joinMembership(dob ? { date_of_birth: dob } : {});

      if (res.ok && res.data?.success && res.data.data?.membership) {
        if (typeof MeherToast !== 'undefined') {
          MeherToast.success('Membership Activated!', `Your ID: ${res.data.data.membership.membership_code}`);
        }
        this._renderActivePass(enrollBox, res.data.data.membership, true);
        return;
      }

      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<i class="bi bi-award"></i> Join Membership — Free';
      }

      const msg = res.data?.message || 'Could not complete membership registration.';
      if (fb) {
        fb.style.display = '';
        fb.innerHTML = `<div class="alert alert-danger py-2 px-3 mb-0" style="font-size:0.88rem;">${msg}</div>`;
      }
      if (res.status === 409 && res.data?.errors?.membership) {
        this._renderActivePass(enrollBox, res.data.errors.membership);
      }
    });
  },

  _renderActivePass(container, m, justJoined = false) {
    container.innerHTML = `
      ${justJoined ? `
        <div class="alert alert-success d-flex align-items-center gap-2 mb-4" role="alert">
          <i class="bi bi-check-circle-fill fs-5"></i>
          <div><strong>Welcome to Meher Membership!</strong> Your Free Lifetime Membership is now active.</div>
        </div>` : ''}
      <div class="membership-pass-card mx-auto" style="max-width:540px;">
        <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <span class="membership-pill"><i class="bi bi-award-fill"></i> ${m.plan_name || 'Free Lifetime Membership'}</span>
          <span class="badge bg-success px-3 py-2 text-uppercase" style="font-size:0.7rem;letter-spacing:0.08em;">
            ${m.status || 'active'}
          </span>
        </div>
        <div style="font-size:0.8rem;color:rgba(255,255,255,0.7);text-transform:uppercase;letter-spacing:0.1em;">Membership ID</div>
        <div class="membership-code-badge mt-1 mb-3">${m.membership_code}</div>
        <div class="row g-2" style="font-size:0.86rem;color:rgba(255,255,255,0.85);">
          <div class="col-sm-6">
            <span style="color:rgba(255,255,255,0.6);">Member:</span> <strong>${m.customer_name || ''}</strong>
          </div>
          <div class="col-sm-6">
            <span style="color:rgba(255,255,255,0.6);">Joined:</span> <strong>${this.formatJoinDate(m.joined_at)}</strong>
          </div>
          ${m.date_of_birth ? `
          <div class="col-sm-6">
            <span style="color:rgba(255,255,255,0.6);">Birthday:</span> <strong>${this.formatJoinDate(m.date_of_birth)}</strong>
          </div>` : ''}
        </div>
        <div class="d-flex flex-wrap gap-2 mt-4">
          <a href="my-account.html" class="btn btn-gold btn-sm"><i class="bi bi-person-badge"></i> View in My Account</a>
          <a href="shop.html" class="btn btn-outline-white btn-sm"><i class="bi bi-bag"></i> Explore Collections</a>
        </div>
      </div>`;
  },

  /* ---- MY ACCOUNT DASHBOARD INTEGRATION ---- */
  async renderAccountSection(containerId = 'accountMembershipContainer') {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = `
      <div class="d-flex align-items-center gap-2 py-2" style="color:var(--color-text-muted);font-size:0.9rem;">
        <span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
        <span>Loading membership details…</span>
      </div>`;

    const status = await this.getMyMembership();

    if (!status.ok) {
      container.innerHTML = `<p class="mb-0" style="color:var(--color-text-muted);font-size:0.9rem;">Could not load membership status.</p>`;
      return;
    }

    if (status.isMember && status.membership) {
      const m = status.membership;
      const todayStr = new Date().toISOString().split('T')[0];
      const benefitsHTML = (m.benefits || []).map(b => `
        <div class="col-md-6">
          <div class="d-flex align-items-start gap-2 p-2 rounded-3" style="background:var(--color-cream);border:1px solid var(--color-beige);">
            <i class="bi ${b.icon || 'bi-check2-circle'}" style="color:var(--color-brand-red);margin-top:2px;"></i>
            <div>
              <div style="font-size:0.86rem;font-weight:600;color:var(--color-text-primary);">${b.title}</div>
              <div style="font-size:0.78rem;color:var(--color-text-muted);">${b.description}</div>
            </div>
          </div>
        </div>`).join('');

      container.innerHTML = `
        <div class="membership-pass-card mb-3">
          <div class="d-flex justify-content-between align-items-start flex-wrap gap-3">
            <div>
              <span class="membership-pill mb-2"><i class="bi bi-award-fill"></i> ${m.plan_name}</span>
              <div class="mt-2" style="font-size:0.75rem;color:rgba(255,255,255,0.68);text-transform:uppercase;letter-spacing:0.1em;">Membership ID</div>
              <div class="membership-code-badge mt-1">${m.membership_code}</div>
            </div>
            <div class="text-sm-end">
              <span class="badge bg-success px-3 py-2 text-uppercase mb-2">${m.status}</span>
              <div style="font-size:0.82rem;color:rgba(255,255,255,0.8);">Joined on ${this.formatJoinDate(m.joined_at)}</div>
              <div style="font-size:0.82rem;color:rgba(255,255,255,0.85);margin-top:0.25rem;">
                Birthday: <strong id="accountSavedDobText">${m.date_of_birth ? this.formatJoinDate(m.date_of_birth) : 'Not set'}</strong>
              </div>
              <button type="button" class="btn btn-outline-white btn-sm mt-2" id="editBirthdayBtn" style="font-size:0.76rem;padding:0.25rem 0.65rem;">
                <i class="bi bi-calendar-event"></i> ${m.date_of_birth ? 'Edit Birthday' : 'Add Birthday'}
              </button>
            </div>
          </div>

          <form id="editBirthdayForm" class="mt-3 pt-3" style="display:none;border-top:1px solid rgba(255,255,255,0.16);">
            <div class="row g-2 align-items-end">
              <div class="col-sm-6">
                <label for="accountDobInput" class="form-label mb-1" style="font-size:0.8rem;color:rgba(255,255,255,0.85);">Date of Birth</label>
                <input type="date" class="form-control form-control-sm" id="accountDobInput" name="date_of_birth"
                  value="${m.date_of_birth || ''}" max="${todayStr}" required>
              </div>
              <div class="col-sm-6 d-flex gap-2">
                <button type="submit" class="btn btn-gold btn-sm" id="saveBirthdayBtn">Save Birthday</button>
                <button type="button" class="btn btn-outline-white btn-sm" id="cancelBirthdayBtn">Cancel</button>
              </div>
            </div>
            <div id="editBirthdayFeedback" class="mt-2" style="display:none;"></div>
          </form>
        </div>
        <div class="row g-2">${benefitsHTML}</div>`;

      const editBtn    = document.getElementById('editBirthdayBtn');
      const dobForm    = document.getElementById('editBirthdayForm');
      const cancelBtn  = document.getElementById('cancelBirthdayBtn');
      const feedbackEl = document.getElementById('editBirthdayFeedback');

      editBtn?.addEventListener('click', () => {
        if (!dobForm) return;
        dobForm.style.display = dobForm.style.display === 'none' ? '' : 'none';
        if (feedbackEl) feedbackEl.style.display = 'none';
      });
      cancelBtn?.addEventListener('click', () => {
        if (dobForm) dobForm.style.display = 'none';
        if (feedbackEl) feedbackEl.style.display = 'none';
      });

      dobForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const dobVal = document.getElementById('accountDobInput')?.value.trim() || '';
        const saveBtn = document.getElementById('saveBirthdayBtn');

        if (!dobVal || !/^\d{4}-\d{2}-\d{2}$/.test(dobVal) || dobVal > todayStr) {
          if (feedbackEl) {
            feedbackEl.style.display = '';
            feedbackEl.innerHTML = `<div class="alert alert-danger py-1 px-2 mb-0" style="font-size:0.8rem;">Please choose a valid past date of birth.</div>`;
          }
          return;
        }

        if (saveBtn) {
          saveBtn.disabled = true;
          saveBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Saving…';
        }
        if (feedbackEl) feedbackEl.style.display = 'none';

        const res = await this.updateBirthday(dobVal);

        if (res.ok && res.data?.success) {
          if (typeof MeherToast !== 'undefined') {
            MeherToast.success('Birthday Updated', 'Your date of birth has been saved.');
          }
          await this.renderAccountSection(containerId);
          return;
        }

        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.textContent = 'Save Birthday';
        }
        if (feedbackEl) {
          feedbackEl.style.display = '';
          feedbackEl.innerHTML = `<div class="alert alert-danger py-1 px-2 mb-0" style="font-size:0.8rem;">${res.data?.message || 'Could not update birthday.'}</div>`;
        }
      });
      return;
    }

    // Not yet a member -> Show Join Membership card
    container.innerHTML = `
      <div class="p-4 rounded-3 d-flex align-items-center justify-content-between flex-wrap gap-3"
        style="background:var(--color-cream);border:1px solid var(--color-gold);">
        <div>
          <div class="d-flex align-items-center gap-2 mb-1">
            <i class="bi bi-award" style="color:var(--color-brand-red);font-size:1.25rem;"></i>
            <strong style="font-family:var(--font-heading);font-size:1.15rem;">Free Lifetime Membership</strong>
          </div>
          <p class="mb-0" style="font-size:0.88rem;color:var(--color-text-muted);">
            Join for free to unlock early access to Sambalpuri collections, birthday perks, and festive promotions.
          </p>
        </div>
        <div class="d-flex gap-2">
          <button type="button" class="btn btn-primary btn-sm" id="accountQuickJoinBtn">
            <i class="bi bi-award"></i> Join Membership
          </button>
          <a href="membership.html" class="btn btn-outline btn-sm">Learn More</a>
        </div>
      </div>`;

    document.getElementById('accountQuickJoinBtn')?.addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span> Joining…';
      const res = await this.joinMembership({});
      if (res.ok && res.data?.success) {
        if (typeof MeherToast !== 'undefined') {
          MeherToast.success('Membership Activated!', `ID: ${res.data.data?.membership?.membership_code || ''}`);
        }
        await this.renderAccountSection(containerId);
      } else {
        btn.disabled = false;
        btn.innerHTML = '<i class="bi bi-award"></i> Join Membership';
        if (typeof MeherToast !== 'undefined') {
          MeherToast.error('Could Not Join', res.data?.message || 'Please try again.');
        }
      }
    });
  },

  /* ---- CHECKOUT INTEGRATION ---- */
  async renderCheckoutSection(containerId = 'checkoutMembershipBox') {
    const container = document.getElementById(containerId);
    if (!container) return;

    const status = await this.getMyMembership();
    if (!status.ok) return;

    if (status.isMember && status.membership) {
      const m = status.membership;
      const benefitItems = Array.isArray(m.benefits) ? m.benefits : [];
      const benefitTags = benefitItems.map(b =>
        `<li style="font-size:0.76rem;color:var(--color-text-secondary);"><i class="bi bi-check2 text-success me-1"></i>${b.title}</li>`
      ).join('');

      container.style.display = '';
      container.innerHTML = `
        <div class="checkout-member-box mb-3">
          <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-1">
            <span style="font-size:0.82rem;font-weight:700;color:var(--color-brand-red);">
              <i class="bi bi-award-fill me-1"></i> ${m.plan_name} Active
            </span>
            <span style="font-family:monospace;font-size:0.75rem;font-weight:700;color:var(--color-text-primary);">${m.membership_code}</span>
          </div>
          ${benefitTags ? `<ul class="list-unstyled mb-1 mt-2 d-flex flex-column gap-1">${benefitTags}</ul>` : ''}
          <p class="mb-0 mt-1" style="font-size:0.75rem;color:var(--color-text-muted);">
            Have an approved member coupon? Enter it below.
          </p>
        </div>`;
    } else {
      container.style.display = '';
      container.innerHTML = `
        <div class="checkout-member-box mb-3 d-flex align-items-center justify-content-between gap-2 flex-wrap">
          <div style="font-size:0.8rem;color:var(--color-text-secondary);">
            <i class="bi bi-award text-brand me-1"></i> Unlock Free Lifetime Member perks
          </div>
          <a href="membership.html" style="font-size:0.78rem;font-weight:700;color:var(--color-brand-red);">Join Free <i class="bi bi-arrow-right"></i></a>
        </div>`;
    }
  },
};

window.MeherMembership = MeherMembership;
