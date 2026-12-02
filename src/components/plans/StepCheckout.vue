<template>
  <div class="co">
    <header>
      <h1 class="pl-h1">Giao hàng và thanh toán</h1>
      <p class="pl-lead">Chọn ngày giao, điền nơi nhận và trả trước một lần. Tiền vào trước để xưởng sơ chế Mova Fresh bắt đầu chuẩn bị cho bạn.</p>
    </header>

    <!-- 1. Giao hàng -->
    <section class="pl-card sec">
      <h2 class="pl-h2">1. Ngày và giờ giao</h2>
      <div class="pl-chips freq-chips">
        <span class="pl-chip freq-chip on">
          <span class="freq-title">1 lần mỗi tuần</span>
          <span class="pl-pill recommend-pill">Tối ưu phí thùng &amp; ship 39.000đ/hộp</span>
        </span>
      </div>

      <label class="pl-label" for="first-date">Ngày bắt đầu sớm nhất (không bắt buộc)</label>
      <div class="date-field-wrap" :class="{ 'is-date-active': isDateMode }">
        <input
          id="first-date"
          ref="firstDateRef"
          v-model="c.startDate"
          class="pl-input date-input"
          :type="isDateMode ? 'date' : 'text'"
          :readonly="!isDateMode"
          placeholder="Chọn ngày (Mova Fresh tự chọn sớm nhất)"
          :min="minSelectableDate || undefined"
          :disabled="loadingDates"
          @focus="activateDatePicker"
          @click="activateDatePicker"
          @blur="onDateBlur"
          @change="changeStartDate"
        />
        <span v-if="!isDateMode" class="date-ico-right" aria-hidden="true">
          <Calendar :size="18" :stroke-width="2" />
        </span>
      </div>
      <div v-if="dateReconcileNotice" class="pl-panel good date-reconcile-banner" data-testid="date-reconcile-notice" role="status">
        <CalendarCheck :size="17" aria-hidden="true" class="earliest-ico" />
        <span>{{ dateReconcileNotice }}</span>
      </div>
      <div v-else-if="earliestFeasible" class="earliest-banner" data-testid="earliest-available" role="status">
        <CalendarCheck :size="16" aria-hidden="true" class="earliest-ico" />
        <span><b>Sớm nhất khả dụng:</b> {{ fmtDay(earliestFeasible.delivery_date) }} · {{ earliestFeasible.slot.label }}</span>
      </div>
      <p v-if="dateSnapNotice" class="pl-note need" role="status">{{ dateSnapNotice }}</p>
      <p class="pl-note">Mova Fresh tự động bỏ qua ngày đã chốt sổ và tìm lịch phù hợp từ ngày bạn chọn<template v-if="availDatesMeta.min_lead_hours"> (đặt trước tối thiểu {{ availDatesMeta.min_lead_hours }} giờ)</template>.</p>

      <!-- 2-tầng chọn nhanh ngày & khung giờ giao khả dụng (tinh gọn) -->
      <div v-if="selectableAvailDates.length" class="avail-board" data-testid="available-dates">
        <div class="avail-tier-head">
          <p class="pl-label avail-board-title">Chọn nhanh ngày giao đầu tiên</p>
          <span class="avail-hint-tag">Chỉ hiện ngày còn suất</span>
        </div>
        <!-- Tầng 1: Thanh chọn ngày ngang gọn -->
        <div class="date-pills-grid" role="radiogroup" aria-label="Chọn nhanh ngày giao khả dụng">
          <button
            v-for="d in selectableAvailDates"
            :key="d.delivery_date"
            type="button"
            role="radio"
            class="date-pill-btn"
            :aria-checked="activeQuickDate === d.delivery_date"
            :class="{
              on: activeQuickDate === d.delivery_date,
              'is-earliest': earliestFeasible?.delivery_date === d.delivery_date
            }"
            :disabled="loadingDates"
            @click="pickQuickDate(d)"
          >
            <span class="dp-top">
              <span class="dp-dow">{{ shortDowOf(d.delivery_date) }}</span>
              <span v-if="earliestFeasible?.delivery_date === d.delivery_date" class="dp-earliest-badge">
                <span class="dp-dot" aria-hidden="true"></span>Sớm nhất
              </span>
            </span>
            <b class="dp-date num avail-day-label">{{ fmtDateOnly(d.delivery_date) }}</b>
          </button>
        </div>

        <!-- Tầng 2: Hàng 3 khung giờ của ngày đang chọn -->
        <div v-if="activeQuickDay" class="slots-tier">
          <p class="pl-label slots-tier-label">Khung giờ ngày <b class="num">{{ fmtDay(activeQuickDay.delivery_date) }}</b></p>
          <div class="avail-slots" role="radiogroup" aria-label="Khung giờ giao">
            <button
              v-for="s in activeQuickDay.slots"
              :key="activeQuickDay.delivery_date + ':' + s.slot_id"
              type="button"
              role="radio"
              class="avail-slot-btn"
              :class="{
                on: c.startDate === activeQuickDay.delivery_date && c.slotId === s.slot_id && isSlotSelectable(activeQuickDay, s, earliestCycleDate, occupiedIntervals),
                'is-green-hour': s.slot_id === 'early_morning_06_08',
                'is-disabled': !isSlotSelectable(activeQuickDay, s, earliestCycleDate, occupiedIntervals)
              }"
              :disabled="!isSlotSelectable(activeQuickDay, s, earliestCycleDate, occupiedIntervals) || loadingDates"
              :aria-checked="c.startDate === activeQuickDay.delivery_date && c.slotId === s.slot_id && isSlotSelectable(activeQuickDay, s, earliestCycleDate, occupiedIntervals)"
              @click="pickAvailableDate(activeQuickDay, s)"
            >
              <span class="slot-left slot-title-line">
                <span v-if="c.startDate === activeQuickDay.delivery_date && c.slotId === s.slot_id && isSlotSelectable(activeQuickDay, s, earliestCycleDate, occupiedIntervals)" class="slot-active-check" aria-hidden="true">
                  <Check :size="13" :stroke-width="2.6" />
                </span>
                <span class="slot-time-label">{{ s.label }}</span>
              </span>
              <span class="slot-row-bottom">
                <span v-if="s.slot_id === 'early_morning_06_08'" class="slot-green-tag">Khung giờ xanh</span>
                <span
                  class="slot-right-pill num"
                  :class="isSlotSelectable(activeQuickDay, s, earliestCycleDate, occupiedIntervals) ? 'is-open' : 'is-off'"
                >
                  <template v-if="isSlotSelectable(activeQuickDay, s, earliestCycleDate, occupiedIntervals)">Còn {{ s.remaining }} suất</template>
                  <template v-else>{{ reasonLabel(s.reason) }}</template>
                </span>
              </span>
            </button>
          </div>
        </div>
      </div>

      <template v-if="options && options.options.length">
        <div v-if="selectableAvailDates.length" class="schedule-sync-bar" data-testid="schedule-sync-summary">
          <CalendarCheck :size="15" aria-hidden="true" class="sync-ico" />
          <span>
            Lịch cố định: <b>{{ selectedDayLabel }} hằng tuần</b>
            <template v-if="selectedSlotObj"> · {{ selectedSlotObj.label }}</template>
            · Báo giờ giao chính xác trước {{ options.lead_time_notice_hours }} giờ
          </span>
        </div>

        <template v-else>
          <p class="pl-label">Ngày giao cố định hằng tuần</p>
          <div class="pl-chips col" role="radiogroup" aria-label="Ngày giao">
            <button
              v-for="(o, i) in options.options"
              :key="o.preferred_days.join()"
              type="button"
              role="radio"
              :aria-checked="c.optionIndex === i"
              class="pl-chip big"
              :class="{ on: c.optionIndex === i }"
              @click="pickOption(i)"
            >
              <b>{{ o.day_labels.join(' và ') }}</b>
              <small>Giao đầu tiên {{ o.first_delivery_label }}</small>
            </button>
          </div>

          <p class="pl-label">Khung giờ (chỉ hiện khung còn chỗ)</p>
          <div class="pl-chips col" role="radiogroup" aria-label="Khung giờ giao">
            <button
              v-for="s in slots"
              :key="s.slot_id"
              type="button"
              role="radio"
              :aria-checked="c.slotId === s.slot_id"
              class="pl-chip slot-chip"
              :class="{ on: c.slotId === s.slot_id, 'green-slot': s.slot_id === 'early_morning_06_08' }"
              @click="pickSlot(s.slot_id)"
            >
              <span class="slot-text">{{ s.label }}</span>
              <span v-if="s.slot_id === 'early_morning_06_08'" class="slot-badge">Freeship / Ưu đãi khung giờ xanh -15.000đ</span>
            </button>
          </div>
          <p class="pl-note">Mova Fresh báo khung giờ giao chính xác cho bạn trước {{ options.lead_time_notice_hours }} giờ.</p>
        </template>

        <p v-if="hasFullDate" class="pl-error" role="alert" data-testid="capacity-full">
          Có ngày giao đã hết chỗ. Bạn chọn khung giờ hoặc ngày giao khác để tiếp tục.
        </p>

        <!-- Hướng dẫn giao hàng lạnh: BẮT BUỘC chọn, mặc định "để ở lễ tân + shipper chụp ảnh" -->
        <fieldset class="delivery-instruct-wrap" data-testid="instruction">
          <legend class="pl-label">Hướng dẫn khi giao hàng lạnh <span class="req">(bắt buộc)</span></legend>
          <label v-for="m in INSTRUCTION_MODES" :key="m.mode" class="instr" :class="{ on: c.instruction.mode === m.mode }">
            <input type="radio" name="coInstruction" :value="m.mode" :checked="c.instruction.mode === m.mode" @change="setInstruction(m)" />
            <span>{{ m.label }}</span>
          </label>
          <p v-if="c.instruction.photo_required" class="pl-note">Hàng lạnh để lại nơi nhận thì shipper luôn chụp ảnh làm bằng chứng và gửi vào tuần giao của bạn.</p>
          <input
            v-model="c.instruction.note"
            type="text"
            class="pl-input"
            maxlength="200"
            placeholder="Ghi chú thêm cho shipper (không bắt buộc), ví dụ: gửi bảo vệ tòa B"
            @input="save"
          />
        </fieldset>

        <!-- Dòng nhắc lịch giao cố định -->
        <p class="fixed-delivery-reminder">
          <CalendarCheck :size="17" aria-hidden="true" class="inline-icon-top" />
          <span><b>Lịch giao cố định:</b> Các tuần tiếp theo sẽ tự động giao vào đúng <b>{{ selectedDayLabel }}</b> hàng tuần — bạn có thể đổi ngày hoặc tạm dừng bất kỳ lúc nào trước <b>08:00 sáng ngày D-2</b>.</span>
        </p>
      </template>
      <div v-else-if="options" class="pl-panel warn" role="alert">
        <b>Khu của bạn hiện đã kín chỗ giao.</b>
        <p>Bạn có thể để lại thông tin ở màn đầu để Mova Fresh báo khi có chỗ.</p>
      </div>
    </section>

    <!-- Giao nhanh 24-36 giờ (tự ẩn khi tắt) -->
    <ExpressPanel />

    <!-- 2. Người nhận -->
    <section class="pl-card sec">
      <h2 class="pl-h2">2. Nơi nhận hàng</h2>
      <div class="pl-stack">
        <div>
          <label class="pl-label" for="coName">Tên người nhận</label>
          <input id="coName" v-model="c.name" class="pl-input" type="text" autocomplete="name" placeholder="Ví dụ Nguyễn Thị Lan" @change="save" />
        </div>
        <div>
          <label class="pl-label" for="coPhone">Số điện thoại người nhận</label>
          <div class="phone-row">
            <DialSelect v-model="c.phoneDial" @update:model-value="onPhoneChange" />
            <input
              id="coPhone"
              v-model="c.phone"
              class="pl-input num"
              type="tel"
              inputmode="tel"
              autocomplete="tel"
              placeholder="0908 123 456"
              @input="onPhoneChange"
              @change="save"
            />
            <button
              v-if="!c.phoneVerified"
              class="pl-btn outline sm-btn"
              type="button"
              :disabled="otpBusy"
              @click="requestInlineOtp"
            >
              {{ otpBusy && !showOtpInline ? 'Đang gửi mã…' : (showOtpInline ? 'Đang chờ nhập OTP' : 'Xác thực SĐT (OTP)') }}
            </button>
            <span v-else class="verified-pill" data-testid="phone-verified-badge"><Check :size="14" aria-hidden="true" /> Đã xác thực SĐT</span>
          </div>
          <form
            v-if="showOtpInline && !c.phoneVerified"
            class="inline-otp-box"
            data-testid="inline-otp-box"
            @submit.prevent="verifyOtp"
          >
            <label class="inline-otp-label" for="coOtpInput">Mã xác thực OTP</label>
            <p id="coOtpHint" class="inline-otp-msg">
              Mova Fresh đã gửi mã OTP 6 số đến <b class="num">{{ phoneValue || c.phone }}</b>.
            </p>
            <input
              id="coOtpInput"
              ref="otpInputRef"
              v-model="otpInput"
              class="pl-input num inline-otp-input"
              type="text"
              inputmode="numeric"
              autocomplete="one-time-code"
              pattern="\d{4,10}"
              maxlength="10"
              aria-describedby="coOtpHint"
              placeholder="Nhập mã OTP 6 số"
              required
            />
            <p v-if="otpError" class="pl-error inline-otp-err" role="alert">{{ otpError }}</p>
            <div class="inline-otp-actions">
              <button class="pl-btn primary inline-otp-submit" type="submit" :disabled="otpBusy">
                {{ otpBusy ? 'Đang xác nhận…' : 'Xác nhận OTP' }}
              </button>
              <button
                class="pl-btn outline inline-otp-resend"
                type="button"
                :disabled="otpBusy || otpResendLeft > 0"
                @click="resendInlineOtp"
              >
                {{ otpResendLeft > 0 ? `Gửi lại (${otpResendLeft}s)` : 'Gửi lại mã' }}
              </button>
            </div>
          </form>
          <div v-if="inMiniApp && !c.phoneVerified" class="pl-panel zalo-phone-consent" data-testid="zalo-phone-consent-box">
            <p class="pl-note">Dùng số điện thoại để định danh đơn hàng và bảo toàn số dư Fresh Credit của bạn.</p>
            <button
              type="button"
              class="pl-btn zalo-btn sm-btn"
              data-testid="zalo-phone-btn"
              :disabled="zaloPhoneBusy || otpBusy"
              @click="linkZaloPhone"
            >
              {{ zaloPhoneBusy ? 'Đang xác nhận SĐT…' : 'Xác nhận liên kết SĐT với Zalo' }}
            </button>
          </div>
          <p v-if="phoneErr" class="pl-error phone-err" role="alert">{{ phoneErr }}</p>
        </div>
        <div>
          <label class="pl-label" for="coStreet">Số nhà, tên đường, phường</label>
          <input id="coStreet" v-model="c.street" class="pl-input" type="text" autocomplete="street-address" placeholder="Ví dụ 12 Nguyễn Văn Linh, P. Tân Phong" @change="save" />
        </div>
        <div>
          <label class="pl-label" for="coWard">Phường/xã <span class="muted">(không bắt buộc, giúp Mova Fresh gom tuyến giao nhanh hơn)</span></label>
          <input id="coWard" v-model="c.ward" class="pl-input" type="text" maxlength="60" autocomplete="address-level3" placeholder="Ví dụ Tân Phong" data-testid="ward" @change="save" />
        </div>
        <div v-if="options">
          <label class="pl-label" for="coArea">Quận/huyện</label>
          <select id="coArea" v-model="c.district" class="pl-input" @change="save">
            <option v-for="d in options.districts" :key="d" :value="d">{{ d }}, {{ options.province }}</option>
          </select>
        </div>
      </div>
    </section>

    <!-- 3. Thanh toán -->
    <section class="pl-card sec">
      <h2 class="pl-h2">3. Thanh toán</h2>
      <p v-if="phoneNotVerified" class="pl-panel warn" role="alert" data-testid="phone-not-verified">{{ phoneNotVerifiedMsg }}</p>
      <div v-if="needsAuth" class="pl-panel warn needs-auth-box" role="status" data-testid="needs-auth">
        <p>
          {{
            inMiniApp
              ? 'Đăng nhập Zalo hoặc xác nhận số điện thoại ở mục 2 để Mova Fresh tính số tiền chính xác và bảo toàn số dư Fresh Credit của bạn.'
              : 'Xác thực số điện thoại ở mục 2 để Mova Fresh tính số tiền chính xác cho bạn (giá, ưu đãi và lịch trừ tiền do hệ thống tính, không ước lượng).'
          }}
        </p>
        <button
          v-if="inMiniApp"
          type="button"
          class="pl-btn zalo-btn sm-btn"
          data-testid="checkout-zalo-signin"
          :disabled="zaloAuthBusy"
          @click="loginZaloInCheckout"
        >
          {{ zaloAuthBusy ? 'Đang đăng nhập Zalo…' : 'Tiếp tục với Zalo' }}
        </button>
      </div>
      <p v-else-if="!preview && store.error" class="pl-error" role="alert">{{ store.error }}</p>
      <p v-else-if="!preview" class="pl-note">Chọn ngày và khung giờ giao để xem số tiền chi tiết.</p>

      <div class="methods" role="radiogroup" aria-label="Hình thức thanh toán">
        <!-- a. Fresh Credit -->
        <div class="method" :class="{ on: c.method === 'fresh_credit' }">
          <button type="button" role="radio" :aria-checked="c.method === 'fresh_credit'" class="m-head" @click="setMethod('fresh_credit')">
            <span class="radio" :class="{ on: c.method === 'fresh_credit' }"></span>
            <span class="m-title">Gói Suất ăn trả trước (Fresh Credit) <span class="pl-pill">Ưu đãi chiết khấu khi mua gói</span></span>
          </button>
          <div v-if="preview && c.method === 'fresh_credit'" class="m-body">
            <div v-if="fc.covered" class="pl-panel good fc-summary-box" data-testid="credit-covered">
              <div class="fc-summary-rows">
                <div class="fc-summary-row">
                  <span>Số dư Fresh Credit hiện có</span>
                  <b class="num">{{ fmt(fc.balance_vnd) }}</b>
                </div>
                <div class="fc-summary-row">
                  <span>Cần thanh toán Tuần 1</span>
                  <b class="num">{{ fmt(fc.week1_payable_vnd) }}</b>
                </div>
              </div>
              <div class="fc-summary-badge-row">
                <span class="fc-enough-badge"><Check :size="14" aria-hidden="true" /> Đủ số dư — Không cần nạp thêm</span>
              </div>
            </div>
            <div v-else class="offers" role="radiogroup" aria-label="Gói suất ăn trả trước">
              <p class="pl-note" data-testid="credit-shortfall">
                Fresh Credit hiện có {{ fmt(fc.balance_vnd) }}, tuần 1 cần {{ fmt(fc.week1_payable_vnd) }}: còn thiếu <b class="num">{{ fmt(fc.shortfall_vnd) }}</b>.
                <template v-if="fc.pack_id">Gói nhỏ nhất đủ phần thiếu là <b>{{ fc.pack_label || exactLabel }}</b> (trả {{ fmt(fc.pay_vnd) }}, nhận {{ fmt(fc.credit_received_vnd) }}).</template>
              </p>
              <button v-if="fc.pack_id" type="button" role="radio" :aria-checked="c.packId === 'exact'" class="offer" :class="{ on: c.packId === 'exact' }" @click="setPack('exact')">
                <span class="offer-n">{{ exactLabel }}</span>
                <span class="offer-get num">Nhận {{ fmt(fc.credit_received_vnd) }}</span>
                <span class="offer-pay num">Trả {{ fmt(fc.pay_vnd) }}</span>
              </button>
              <button v-for="p in fc.packs" :key="p.pack_id" type="button" role="radio" :aria-checked="c.packId === p.pack_id" class="offer" :class="{ on: c.packId === p.pack_id }" @click="setPack(p.pack_id)">
                <span class="offer-n">{{ p.label }}</span>
                <span class="offer-get num">Nhận {{ fmt(p.credit_received_vnd) }}</span>
                <span class="offer-pay num">Trả {{ fmt(p.pay_vnd) }}</span>
              </button>
              <p v-if="!fc.pack_id" class="pl-error" role="alert">Chưa có Gói Suất ăn trả trước đủ giá trị cho phần thiếu. Hãy chọn cách trả khác.</p>
            </div>
            <p class="pl-note">
              Fresh Credit là điểm bữa ăn trả trước, chỉ dùng để đổi suất ăn tại Mova Fresh; không rút tiền mặt trực tiếp và không chuyển nhượng.
              <template v-if="fc.covered">Tuần 1 trừ ngay từ Fresh Credit, các tuần sau tự trừ trước giờ giao {{ chargeHours }} giờ (72 tiếng).</template>
              <template v-else>Tuần 1 sẽ được trừ khi Fresh Credit đủ; các tuần sau tự trừ trước giờ giao {{ chargeHours }} giờ (72 tiếng).</template>
            </p>
            <div v-if="packOrder" class="pl-panel warn" role="status" data-testid="pack-order">
              <b>Chuyển khoản để mua gói</b>
              <p>Chuyển đúng <b class="num">{{ fmt(packOrder.pay_vnd) }}</b> với nội dung <b class="ref">{{ packOrder.transfer_content }}</b>. Khi tiền về, Mova Fresh cộng {{ fmt(packOrder.credit_received_vnd) }} vào Fresh Credit, rồi bạn bấm kích hoạt gói lại.</p>
            </div>
          </div>
        </div>

        <!-- b. Chuyển khoản -->
        <div class="method" :class="{ on: c.method === 'bank_transfer_4w' }">
          <button type="button" role="radio" :aria-checked="c.method === 'bank_transfer_4w'" class="m-head" @click="setMethod('bank_transfer_4w')">
            <span class="radio" :class="{ on: c.method === 'bank_transfer_4w' }"></span>
            <span class="m-title">Chuyển khoản VietQR một lần cho cả chu kỳ<span v-if="preview">&nbsp;{{ preview.cycle_weeks.length }} tuần</span></span>
          </button>
          <div v-if="preview && c.method === 'bank_transfer_4w'" class="m-body bank">
            <div class="bank-info">
              <p class="bank-amount-row">Số tiền cần chuyển: <b class="num big">{{ fmt(preview.bank_transfer_4w.pay_vnd) }}</b></p>
              <div class="bank-sample-card">
                <div><span>Ngân hàng:</span><b>{{ bank.bankName }}</b></div>
                <div><span>Số tài khoản:</span><b class="num">{{ bank.accountNo }}</b></div>
                <div><span>Chủ tài khoản:</span><b>{{ bank.accountName }}</b></div>
                <div><span>Nội dung dự kiến:</span><b class="ref">{{ bankPreviewContent }}</b></div>
              </div>
              <p class="pl-note">Giữ đúng nội dung chuyển khoản khi xác nhận để hệ thống tự đối soát và bắt đầu sơ chế ngay khi tiền về.</p>
            </div>
            <VietQrPreview :amount="preview.bank_transfer_4w.pay_vnd" :transfer-content="bankPreviewContent" />
          </div>
        </div>

        <!-- c. Liên kết thẻ -->
        <div class="method" :class="{ on: c.method === 'card' }">
          <button type="button" role="radio" :aria-checked="c.method === 'card'" class="m-head" @click="setMethod('card')">
            <span class="radio" :class="{ on: c.method === 'card' }"></span>
            <span class="m-title">Trừ tiền định kỳ qua Thẻ / Ví đối tác (MoMo, ZaloPay, VNPAY, Thẻ quốc tế)</span>
          </button>
          <div v-if="c.method === 'card'" class="m-body">
            <div class="partners-strip" aria-label="Đối tác hỗ trợ">
              <span class="partner-pill">MoMo</span>
              <span class="partner-pill">ZaloPay</span>
              <span class="partner-pill">VNPAY</span>
              <span class="partner-pill">Thẻ quốc tế</span>
            </div>
            <div class="unlink-commitment">
              <span class="c-shield" aria-hidden="true"><ShieldCheck :size="20" :stroke-width="2" /></span>
              <div>
                <b>Cam kết minh bạch:</b> Tự động trừ từng tuần trước giờ giao {{ chargeHours }} giờ (72 tiếng). Bạn có thể hủy liên kết thẻ/ví đối tác bất kỳ lúc nào chỉ với 1 chạm.
              </div>
            </div>
            <div v-if="store.cardLinkNeeded" class="card-link-callout" data-testid="card-link-needed" role="status">
              <p class="card-callout-text" data-testid="card-state">
                Chưa liên kết thẻ hoặc ví đối tác. Hãy liên kết để kích hoạt trừ tiền tự động trước mỗi tuần giao.
              </p>
              <button class="pl-btn primary sm-btn" type="button" data-testid="link-card-open" @click="linkOpen = true">Liên kết Thẻ / Ví đối tác ngay</button>
            </div>
            <div v-else class="card-linked-bar">
              <p v-if="preview" class="pl-note" data-testid="card-state">
                <span class="inline-status"><Check :size="14" aria-hidden="true" /> Đã liên kết thẻ/ví đối tác.</span>
              </p>
              <button class="pl-btn outline sm-btn" type="button" data-testid="link-card-open" @click="linkOpen = true">{{ preview ? 'Quản lý liên kết thẻ/ví' : 'Liên kết hoặc quản lý thẻ/ví' }}</button>
            </div>
            <ul v-if="preview" class="charges">
              <li v-for="(ch, i) in preview.card.charges" :key="i">
                <span>{{ ch.now ? 'Hôm nay' : fmtDeadline(new Date(ch.charge_at)) }}<small class="muted"> · tuần {{ ch.week_index + 1 }}</small></span>
                <b class="num">{{ fmt(ch.amount_vnd) }}</b>
              </li>
            </ul>
            <p class="pl-note">Thẻ/ví không trừ được thì Mova Fresh báo ngay để bạn cập nhật trước hạn đổi món.</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Voucher / Mã ưu đãi -->
    <section v-if="preview" class="pl-card sec voucher-card">
      <h2 class="pl-h2">Mã ưu đãi / Voucher</h2>
      <div class="voucher-box">
        <input
          v-model="voucherInput"
          class="pl-input num voucher-input"
          type="text"
          placeholder="Nhập mã giới thiệu MOVA-XXXX hoặc THEQUATANG"
          style="text-transform: uppercase;"
          :disabled="Boolean(appliedVoucher)"
          @keyup.enter="applyVoucher"
        />
        <button
          v-if="!appliedVoucher"
          class="pl-btn outline"
          type="button"
          @click="applyVoucher"
        >
          Áp dụng
        </button>
        <button
          v-else
          class="pl-btn ghost"
          type="button"
          @click="removeVoucher"
        >
          Gỡ bỏ
        </button>
      </div>
      <div v-if="appliedVoucher" class="applied-voucher">
        <span class="v-tag"><Check :size="15" aria-hidden="true" /> {{ appliedVoucher.name }}</span>
        <span v-if="appliedVoucher.discountVnd > 0" class="v-amt num">-{{ fmt(appliedVoucher.discountVnd) }}</span>
      </div>
      <p v-if="voucherMsg" :class="appliedVoucher ? 'v-success' : 'pl-error'" style="margin: 0; font-size: 14px;">
        {{ voucherMsg }}
      </p>
    </section>

    <!-- 4. Cam kết & Điều khoản giao dịch từ xa (luôn hiển thị checkbox đồng ý kể cả khi preview chưa sẵn sàng) -->
    <section class="pl-card sec terms" data-testid="checkout-terms">
      <div class="terms-toggle-bar" @click="showTerms = !showTerms">
        <h2 class="pl-h2" style="margin: 0;">Điều khoản giao dịch từ xa &amp; Chính sách đổi trả</h2>
        <button type="button" class="terms-toggle-btn" :aria-expanded="showTerms">
          <ChevronUp v-if="showTerms" :size="16" aria-hidden="true" />
          <ChevronDown v-else :size="16" aria-hidden="true" />
          <span>{{ showTerms ? 'Thu gọn' : 'Chi tiết chính sách bảo vệ' }}</span>
        </button>
      </div>

      <div v-show="showTerms" class="terms-collapsible">
        <div class="legal-badge">
          <Scale :size="14" aria-hidden="true" />
          <span>Tuân thủ Luật Bảo vệ quyền lợi người tiêu dùng 19/2023/QH15 &amp; Nghị định 52/2024/NĐ-CP</span>
        </div>
        <ul class="rules legal-list">
          <li><b>Cam kết dừng gói 1 chạm bất kỳ lúc nào:</b> Bạn có thể chủ động bấm Dừng gói hoặc Hủy liên kết thẻ/ví đối tác ngay tại trang tài khoản mà không cần gọi tổng đài hay chờ duyệt phức tạp.</li>
          <li><b>Cam kết hoàn tiền trong vòng 7 ngày làm việc:</b> Khi dừng gói giữa chừng, Mova Fresh hoàn trả 100% tiền ăn tương ứng với các bữa ăn chưa giao về đúng phương thức/tài khoản nguồn (tất toán lại phần ưu đãi chiết khấu chu kỳ dài nếu dừng trước hạn theo đúng giá trị bữa ăn thực tế).</li>
          <li><b>Báo trước 7 ngày làm việc trước khi hết chu kỳ gói:</b> Hệ thống thông báo thực đơn và số tiền dự kiến trước 7 ngày làm việc để bạn chủ động quyết định tiếp tục hoặc tạm dừng; tuyệt đối KHÔNG âm thầm tự động gia hạn gói lớn.</li>
          <li><b>Linh hoạt tạm hoãn:</b> Được tạm hoãn tối đa {{ maxSkip }} tuần trong mỗi chu kỳ 4 tuần (chỉ cần báo trước giờ chốt sổ D-2) mà không mất ưu đãi hay bị phạt.</li>
          <li><b>Minh bạch hóa đơn điện tử:</b> Xuất hóa đơn điện tử GTGT hợp lệ tại mỗi lần giao hàng theo đúng quy định tại Điều 9 Nghị định 254/2026/NĐ-CP.</li>
        </ul>
      </div>

      <ul v-if="preview" class="rules" style="margin-top: 14px;">
        <li>Gói cam kết <b>{{ preview.cycle_weeks.length }} tuần</b> liên tục để nhà máy lên kế hoạch thu mua nông sản tận vườn.</li>
        <li>Bạn được <b>tạm hoãn tối đa {{ maxSkip }} tuần</b> trong chu kỳ, báo trước hạn đổi món của tuần đó.</li>
        <li>
          Hạn đổi món của từng tuần (trước giờ chốt sổ nhà máy):
          <ul class="deadlines">
            <li v-for="w in preview.cycle_weeks" :key="w.week_index">
              <span>Tuần {{ w.week_index + 1 }}</span>
              <b>trước {{ fmtDeadline(new Date(w.cutoff_at)) }}</b>
            </li>
          </ul>
        </li>
        <!-- Tuần dời vì nghỉ lễ Tết: máy chủ trả shifted_from (ngày khách chọn ban đầu) -->
        <li v-for="w in preview.shifted_weeks" :key="'sh' + w.week_index" data-testid="shifted-notice">
          <b>Tuần {{ w.week_index + 1 }}</b> giao ngày <b>{{ fmtDay(w.delivery_date) }}</b> thay vì {{ fmtDay(w.shifted_from) }} vì nghỉ lễ Tết.
        </li>
      </ul>
      <div class="checkbox-stack">
        <label class="agree">
          <input v-model="c.agree" type="checkbox" @change="save" />
          <span>
            Tôi đã đọc và đồng ý với
            <router-link to="/terms" :target="inMiniApp ? undefined : '_blank'" class="legal-link" @click.stop>Điều khoản giao dịch từ xa</router-link>,
            <router-link to="/refund-policy" :target="inMiniApp ? undefined : '_blank'" class="legal-link" @click.stop>Chính sách hoàn tiền 7 ngày</router-link> và
            <router-link to="/privacy" :target="inMiniApp ? undefined : '_blank'" class="legal-link" @click.stop>Chính sách bảo mật</router-link>
            của Mova Fresh.
          </span>
        </label>
        <label class="agree newsletter">
          <input v-model="c.newsletterOptin" type="checkbox" @change="save" />
          <span>Đăng ký nhận bản tin công thức nấu ăn từ Đầu bếp Mova Fresh &amp; ưu đãi định kỳ qua Email (Tặng ngay +15.000đ Fresh Credit).</span>
        </label>
      </div>
    </section>

    <!-- 5. Câu hỏi thường gặp theo ngữ cảnh trước khi thanh toán -->
    <section class="pl-card sec checkout-faqs-section">
      <h2 class="pl-h2" style="margin-bottom: 2px;">Câu hỏi thường gặp khi thanh toán</h2>
      <p class="pl-note" style="margin-top: 0; margin-bottom: 12px;">Giải đáp nhanh những băn khoăn phổ biến trước khi bạn hoàn tất đăng ký:</p>
      
      <div class="faq-accordion-list">
        <div v-for="faq in checkoutFaqs" :key="faq.id" class="faq-acc-item" :class="{ open: openFaqId === faq.id }">
          <button type="button" class="faq-acc-header" @click="toggleFaq(faq.id)">
            <span class="faq-acc-q">{{ faq.q }}</span>
            <span class="faq-acc-icon" aria-hidden="true">
              <Minus v-if="openFaqId === faq.id" :size="17" />
              <Plus v-else :size="17" />
            </span>
          </button>
          <div v-show="openFaqId === faq.id" class="faq-acc-body" v-html="faq.a"></div>
        </div>
      </div>
    </section>

    <!-- Cảnh báo trùng chu kỳ D + 28 + nút chuyển nhanh -->
    <section v-if="cycleConflictDate" class="pl-card pl-panel warn cycle-conflict" role="alert" data-testid="cycle-conflict-banner">
      <b>Bạn đã có gói giao trong chu kỳ này.</b>
      <p class="pl-note">Vui lòng chọn ngày bắt đầu từ <b>{{ formatDdMmYyyy(cycleConflictDate) }}</b> ({{ fmtDay(cycleConflictDate) }}) trở đi.</p>
      <button type="button" class="pl-btn primary sm-btn" :disabled="loadingDates" data-testid="jump-next-cycle" @click="jumpToEarliestDate">
        Chuyển sang ngày khả dụng gần nhất ({{ formatDdMm(cycleConflictDate) }})
      </button>
    </section>

    <!-- Nút trả tiền -->
    <section class="pay-bar">
      <div v-if="preview" class="pay-breakdown" data-testid="pay-breakdown">
        <div v-if="otherDiscountVnd > 0" class="pay-line green">
          <span>Ưu đãi của gói (thẻ quà tặng, khung giờ xanh):</span>
          <b class="num">-{{ fmt(otherDiscountVnd) }}</b>
        </div>
        <div v-if="referralDiscountVnd > 0" class="pay-line green">
          <span>Ưu đãi người quen giới thiệu ({{ activeRefCode }}):</span>
          <b class="num">-{{ fmt(referralDiscountVnd) }}</b>
        </div>
        <div v-if="c.lockMenu" class="pay-line green" data-testid="lock-menu-line">
          <span>Đã chốt món theo ưu đãi chiến dịch (đổi món bị khóa ở các tuần đã chốt)</span>
        </div>
        <div class="pay-sum">
          <small v-if="payInfo.kind === 'activate'">Tuần 1 trừ từ Fresh Credit hôm nay <span class="rate-note">(~{{ fmt(servingPayToday) }}/suất • {{ fmt(mealPayToday) }}/bữa)</span></small>
          <small v-else-if="payInfo.kind === 'buy_pack'">Hôm nay bạn mua gói để đủ tiền tuần 1</small>
          <small v-else>Hôm nay bạn trả <span class="rate-note">(~{{ fmt(servingPayToday) }}/suất • {{ fmt(mealPayToday) }}/bữa)</span></small>
          <b class="num">{{ fmt(payToday) }}</b>
        </div>
      </div>
      <p v-if="problems.length" class="pl-note need">Còn thiếu: {{ problems.join(', ') }}.</p>
      <p v-if="message" class="pl-error" role="alert">{{ message }}</p>
      <button class="pl-btn orange" type="button" :disabled="problems.length > 0 || busy || loadingDates" @click="pay">{{ payLabel }}</button>
    </section>

    <LinkCardSheet v-if="linkOpen" :linked="Boolean(preview) && !store.cardLinkNeeded && c.method === 'card'" @close="linkOpen = false" @linked="onCardLinked" @unlinked="onCardUnlinked" />
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { Calendar, CalendarCheck, Check, ChevronDown, ChevronUp, Minus, Plus, Scale, ShieldCheck } from 'lucide-vue-next';
import ExpressPanel from './ExpressPanel.vue';
import DialSelect from '../modals/DialSelect.vue';
import LinkCardSheet from '../dashboard/LinkCardSheet.vue';
import VietQrPreview from './VietQrPreview.vue';
import { usePlanFlowStore } from '../../stores/usePlanFlowStore';
import { useMovaStore } from '../../stores/useMovaStore';
import { api } from '../../shared/api';
import { isZaloMiniApp } from '../../services/zaloMiniApp';
import { BUSINESS } from '../../shared/config/business';
import { INSTRUCTION_MODES, payTodayInfo } from '../../shared/api/adapters/checkout';
import { checkoutErrorMessage } from '../../shared/domain/checkoutError';
import {
  hasCycleOverlap,
  isDateCycleBlocked,
  isDateKnownClosed,
  isSlotSelectable,
  pickEarliestFeasibleDate,
  reasonLabel,
  resolveDateCardState,
  resolveMinDeliveryDate
} from '../../shared/domain/deliveryDates';
import { fmt } from '../../shared/utils/formatters';
import { fmtDay, fmtDeadline } from '../../shared/utils/time';
import { normalizeContact, splitPhone } from '../../shared/domain/leads';

const emit = defineEmits(['done']);
const store = usePlanFlowStore();
const account = useMovaStore();
const inMiniApp = isZaloMiniApp();
const c = store.checkout;
const options = computed(() => store.options);
const preview = computed(() => store.preview);
const busy = ref(false);
const message = ref('');
const maxSkip = BUSINESS.subscription.maxSkipWeeksPerCycle;
const chargeHours = BUSINESS.timings.chargeBeforeDeliveryHours;

const showOtpInline = ref(false);
const otpInput = ref('');
const otpInputRef = ref(null);
const otpError = ref('');
const otpBusy = ref(false);
const otpResendLeft = ref(0);
let otpCountdownTimer = null;
let otpAbortController = null;
const zaloAuthBusy = ref(false);
const zaloPhoneBusy = ref(false);
const packOrder = ref(null);
const phoneErr = ref('');
const showTerms = ref(false);
const linkOpen = ref(false);
const phoneNotVerified = ref(false);
const phoneNotVerifiedMsg = computed(() =>
  inMiniApp
    ? 'Số điện thoại của bạn chưa được xác thực. Vui lòng bấm xác nhận liên kết SĐT với Zalo hoặc xác thực mã OTP ở mục 2 (Nơi nhận hàng) trước khi thanh toán.'
    : checkoutErrorMessage('PHONE_NOT_VERIFIED')
);
const bank = BUSINESS.finance.bank;
const bankPreviewContent = computed(() => {
  const topupCode = account.account?.customer?.topup_code;
  if (topupCode) return `${topupCode} MFS...`;
  const digits = String(phoneValue.value || c.phone || 'XXXXXX').replace(/\D/g, '').slice(-6) || 'XXXXXX';
  return `MOVA-${digits} MFS...`;
});

const voucherInput = ref('');
const voucherMsg = ref('');
const appliedVoucher = ref(null);

const selectedDayLabel = computed(() => {
  const opt = options.value && options.value.options[c.optionIndex];
  return opt ? opt.day_labels.join(' và ') : 'ngày đã chọn';
});

const openFaqId = ref('faq1');

const checkoutFaqs = [
  {
    id: 'faq1',
    q: 'Tôi có bị khóa hợp đồng hay tự động gia hạn không?',
    a: '<p><b>Hoàn toàn không.</b> Bạn có quyền dừng gói 1 chạm bất kỳ lúc nào ngay tại trang tài khoản. Mova Fresh sẽ gửi thông báo trước ít nhất <b>7 ngày làm việc</b> trước khi hết chu kỳ 4 tuần để bạn chủ động quyết định tiếp tục hay dừng lại, và cam kết hoàn tiền 100% các bữa chưa giao trong 7 ngày làm việc.</p>'
  },
  {
    id: 'faq2',
    q: 'Nếu tôi không có ở nhà lúc xe lạnh giao tới thì sao?',
    a: '<p>Bộ thùng carton sóng 3 lớp kèm túi xốp bạc và đá gel sinh học giữ lạnh chuẩn <b>0–4°C suốt 6 giờ</b>. Shipper sẽ gọi điện trước 15 phút, gửi lễ tân/bảo vệ chung cư hoặc đặt trước cửa và chụp ảnh hiện trường rõ nét gửi cho bạn.</p>'
  },
  {
    id: 'faq3',
    q: 'Khi nào tôi có thể đổi món hoặc đổi ngày giao?',
    a: '<p>Bạn có thể đổi từng món trong thực đơn hoặc tạm hoãn chuyến giao thoải mái trước giờ chốt sổ của xưởng sơ chế Mova Fresh là <b>08:00 sáng ngày D-2</b> (trước ngày giao 48 tiếng).</p>'
  },
  {
    id: 'faq4',
    q: 'Tôi có được xuất hóa đơn điện tử GTGT không?',
    a: '<p><b>Có.</b> Căn cứ Điều 9 Nghị định 254/2026/NĐ-CP, hóa đơn điện tử GTGT hợp pháp được phát hành tự động cho từng lần giao hàng thực tế và gửi về email đã đăng ký của bạn.</p>'
  },
  {
    id: 'faq5',
    q: 'Tôi có cần chuẩn bị gia vị gì ở nhà không?',
    a: '<p>Chỉ cần chuẩn bị gia vị bếp cơ bản (dầu ăn, muối, nước lọc). Gói xốt Mova Fresh đặc biệt và toàn bộ nguyên liệu tươi sống sơ chế sẵn đã có trong thùng.</p>'
  }
];

function toggleFaq(id) {
  openFaqId.value = openFaqId.value === id ? '' : id;
}

const slots = computed(() => (options.value && options.value.options[c.optionIndex] ? options.value.options[c.optionIndex].slots : []));
const fc = computed(() => preview.value.fresh_credit);

const householdSize = computed(() => store.plan?.household_size || 2);
const mealsCount = computed(() => store.plan?.quote?.meals_per_week || 5);

const activeRefCode = computed(() => {
  return store.refCode || (appliedVoucher.value?.code?.startsWith('MOVA-') ? appliedVoucher.value.code : '');
});

const referralDiscountVnd = computed(() => (preview.value && preview.value.referral ? preview.value.referral.referee_bonus_vnd : 0));
const otherDiscountVnd = computed(() => (preview.value ? Math.max(0, preview.value.gift_total_vnd - referralDiscountVnd.value) : 0));

// Số tiền phải trả hôm nay: toàn bộ do máy chủ tính. Fresh Credit đủ tuần 1 thì là số trừ từ credit ("Kích hoạt gói"),
// thiếu thì là giá gói trả trước nhỏ nhất đủ phần thiếu; chuyển khoản là cả gói; thẻ/ví là tuần 1.
const payInfo = computed(() => payTodayInfo(preview.value, c.method, { packPayVnd: preview.value ? store.selectedTopupPay() : 0, fmtVnd: fmt }));
const payToday = computed(() => payInfo.value.amount_vnd);

const mealPayToday = computed(() => {
  if (!payToday.value) return 0;
  const weeks = ['card', 'activate'].includes(payInfo.value.kind) ? 1 : 4;
  const count = (mealsCount.value || 5) * weeks;
  return Math.round(payToday.value / count);
});

const servingPayToday = computed(() => {
  return Math.round(mealPayToday.value / (householdSize.value || 1));
});

const payLabel = computed(() => payInfo.value.label);

const needsAuth = computed(() => !account.authUser && store.errorCode === 'AUTH_REQUIRED');
const exactLabel = computed(() => `Gói ${BUSINESS.subscription.defaultWeeks} tuần phù hợp (${(mealsCount.value || 5) * 4} bữa ~ ${(mealsCount.value || 5) * 4 * (householdSize.value || 2)} suất)`);

const hasFullDate = computed(() => {
  const full = new Set([...(preview.value ? preview.value.full_dates : []), ...store.fullDates]);
  const dates = preview.value ? preview.value.deliveries.map((x) => x.delivery_date) : [];
  return dates.length ? dates.some((d) => full.has(d)) : full.size > 0;
});

// Số người nhận đã chuẩn hóa (0xxxxxxxxx cho số Việt Nam, E.164 cho số quốc tế); null nếu chưa hợp lệ.
const phoneValue = computed(() => {
  const n = normalizeContact(c.phone, { dial: c.phoneDial });
  return n && n.type === 'phone' ? n.value : null;
});

const problems = computed(() => {
  const list = [];
  if (cycleConflictDate.value) list.push(`ngày bắt đầu từ ${formatDdMmYyyy(cycleConflictDate.value)} trở đi`);
  if (!c.slotId) list.push('ngày và khung giờ giao');
  if (hasFullDate.value) list.push('ngày giao còn chỗ');
  if (c.name.trim().length < 2) list.push('tên người nhận');
  if (!phoneValue.value) {
    list.push('số điện thoại người nhận hợp lệ');
  } else if (!c.phoneVerified) {
    list.push('xác thực OTP số điện thoại');
  }
  if (c.street.trim().length < 4) list.push('địa chỉ');
  if (c.method === 'card' && store.cardLinkNeeded) list.push('liên kết thẻ/ví đối tác');
  if (!c.agree) list.push('đồng ý với điều khoản dịch vụ');
  return list;
});

const earliestCycleDate = computed(() => options.value?.earliest_delivery_date || availEarliestCycleDate.value || store.errorDetails?.earliest_delivery_date || null);
const occupiedIntervals = computed(() =>
  availOccupiedIntervals.value.length ? availOccupiedIntervals.value : (options.value?.occupied_intervals || [])
);
const selectedFirstDate = computed(() => options.value?.options?.[c.optionIndex]?.first_delivery_date || c.startDate || '');
const cycleConflictDate = computed(() =>
  options.value?.cycle_blocked ||
  store.errorDetails?.earliest_delivery_date ||
  isDateCycleBlocked(selectedFirstDate.value, earliestCycleDate.value, occupiedIntervals.value)
    ? (options.value?.suggested_start_date || store.errorDetails?.earliest_delivery_date || earliestCycleDate.value)
    : null
);
const formatDdMm = (iso) => (iso ? iso.split('-').slice(1).reverse().join('/') : '');
const formatDdMmYyyy = (iso) => (iso ? iso.split('-').reverse().join('/') : '');

async function jumpToEarliestDate() {
  if (!cycleConflictDate.value) return;
  c.startDate = cycleConflictDate.value;
  await changeStartDate();
}

function stopOtpTimer() {
  if (otpCountdownTimer) {
    clearInterval(otpCountdownTimer);
    otpCountdownTimer = null;
  }
  otpResendLeft.value = 0;
}

function startOtpCountdown(seconds = 45) {
  stopOtpTimer();
  otpResendLeft.value = seconds;
  otpCountdownTimer = setInterval(() => {
    if (otpResendLeft.value <= 1) {
      stopOtpTimer();
    } else {
      otpResendLeft.value -= 1;
    }
  }, 1000);
}

function stopSmsOtpListener() {
  if (otpAbortController) {
    otpAbortController.abort();
    otpAbortController = null;
  }
}

async function startSmsOtpListener() {
  if (typeof window === 'undefined' || !('OTPCredential' in window)) return;
  stopSmsOtpListener();
  const ac = new AbortController();
  otpAbortController = ac;
  try {
    const otp = await navigator.credentials.get({
      otp: { transport: ['sms'] },
      signal: ac.signal
    });
    if (!otp?.code) return;
    otpInput.value = otp.code;
    await verifyOtp();
  } catch (err) {
    if (err && err.name === 'AbortError') return;
  }
}

function onPhoneChange() {
  c.phoneVerified = false;
  phoneNotVerified.value = false;
  phoneErr.value = '';
  showOtpInline.value = false;
  otpInput.value = '';
  otpError.value = '';
  stopOtpTimer();
  stopSmsOtpListener();
  save();
}

async function dispatchOtpRequest(cleanPhone) {
  otpInput.value = '';
  otpError.value = '';
  otpBusy.value = true;
  let err = '';
  try {
    err = account.authUser
      ? await account.requestPhoneLink(cleanPhone)
      : await account.requestOtp(cleanPhone);
  } catch (e) {
    err = e instanceof Error ? e.message : 'Không kết nối được máy chủ Mova Fresh. Bạn thử lại nhé.';
  } finally {
    otpBusy.value = false;
  }
  if (err) {
    if (showOtpInline.value) otpError.value = err;
    else phoneErr.value = err;
    return false;
  }
  showOtpInline.value = true;
  startOtpCountdown(45);
  await nextTick();
  otpInputRef.value?.focus?.();
  void startSmsOtpListener();
  return true;
}

async function requestInlineOtp() {
  phoneErr.value = '';
  const cleanPhone = phoneValue.value;
  if (!cleanPhone) {
    phoneErr.value = 'Vui lòng nhập số điện thoại hợp lệ (chọn đúng mã vùng, hoặc gõ đủ dạng +81 90 5678 9012) trước khi xác thực OTP';
    return;
  }
  await dispatchOtpRequest(cleanPhone);
}

async function resendInlineOtp() {
  if (otpBusy.value || otpResendLeft.value > 0) return;
  const cleanPhone = phoneValue.value;
  if (!cleanPhone) {
    otpError.value = 'Số điện thoại không hợp lệ.';
    return;
  }
  await dispatchOtpRequest(cleanPhone);
}

async function verifyOtp() {
  if (otpBusy.value) return;
  stopSmsOtpListener();
  otpBusy.value = true;
  otpError.value = '';
  const targetPhone = phoneValue.value || c.phone;
  let err = '';
  try {
    err = account.authUser
      ? await account.verifyPhoneLink(targetPhone, otpInput.value)
      : await account.verifyOtp(targetPhone, otpInput.value);
  } catch (e) {
    err = e instanceof Error ? e.message : 'Không kết nối được máy chủ Mova Fresh. Bạn thử lại nhé.';
  } finally {
    otpBusy.value = false;
  }
  if (err) {
    otpError.value = err;
    return;
  }
  c.phoneVerified = true;
  phoneNotVerified.value = false;
  showOtpInline.value = false;
  otpInput.value = '';
  stopOtpTimer();
  save();
  await reconcileDatesAfterAuthChange(true);
}

function syncCustomerFieldsFromAccount() {
  const cust = account.account?.customer;
  if (cust) {
    if (!c.name && cust.name) c.name = cust.name;
    if (!c.street && cust.address) c.street = cust.address;
    if (!c.district && cust.district) c.district = cust.district;
    if (cust.phone) {
      const norm = normalizeContact(cust.phone);
      if (norm && norm.type === 'phone') {
        const sp = splitPhone(norm.value);
        c.phoneDial = sp.dial;
        c.phone = sp.national;
      }
    }
  }
}

async function loginZaloInCheckout() {
  if (zaloAuthBusy.value) return;
  zaloAuthBusy.value = true;
  message.value = '';
  try {
    const res = await account.loginWithZaloMiniApp();
    if (!res.ok) {
      message.value = res.message || 'Chưa đăng nhập được bằng Zalo.';
      return;
    }
    syncCustomerFieldsFromAccount();
    if (res.data?.user?.phone_verified) {
      c.phoneVerified = true;
      phoneNotVerified.value = false;
    }
    save();
    await reconcileDatesAfterAuthChange(true);
  } finally {
    zaloAuthBusy.value = false;
  }
}

async function linkZaloPhone() {
  if (zaloPhoneBusy.value) return;
  zaloPhoneBusy.value = true;
  phoneErr.value = '';
  message.value = '';
  try {
    const res = await account.linkPhoneViaZaloMiniApp();
    if (!res.ok) {
      phoneErr.value = res.message || 'Chưa liên kết được số điện thoại Zalo.';
      return;
    }
    const rawPhone = res.data?.user?.phone_local || res.data?.user?.phone || account.account?.customer?.phone || '';
    if (rawPhone) {
      const norm = normalizeContact(rawPhone);
      if (norm && norm.type === 'phone') {
        const sp = splitPhone(norm.value);
        c.phoneDial = sp.dial;
        c.phone = sp.national;
      }
    }
    syncCustomerFieldsFromAccount();
    c.phoneVerified = true;
    phoneNotVerified.value = false;
    save();
    await reconcileDatesAfterAuthChange(true);
  } finally {
    zaloPhoneBusy.value = false;
  }
}

function setInstruction(m) {
  c.instruction.mode = m.mode;
  c.instruction.photo_required = m.photo_required;
  save();
}

async function applyVoucher() {
  voucherMsg.value = '';
  const code = voucherInput.value.trim().toUpperCase();
  if (!code) {
    voucherMsg.value = 'Vui lòng nhập mã ưu đãi';
    return;
  }
  if (code === BUSINESS.incentives.giftCardCode) {
    appliedVoucher.value = { code, name: 'Thẻ quà tặng MOVA Fresh (trải đều 4 tuần)' };
    c.voucherCode = code;
    voucherMsg.value = 'Đã kích hoạt thẻ quà tặng 4 tuần!';
    save();
    return;
  }
  if (!code.startsWith('MOVA-')) {
    voucherMsg.value = 'Mã ưu đãi không hợp lệ hoặc đã hết hạn';
    return;
  }
  // Mã giới thiệu do máy chủ kiểm tra (mã sai, tự giới thiệu, khách không còn là khách mới) khi tính lại giá.
  const prevRef = store.refCode;
  const prevCode = c.voucherCode;
  store.setRef(code);
  c.voucherCode = code;
  await store.loadPreview();
  if (store.errorCode === 'REFERRAL_INVALID' || store.errorCode === 'REFERRAL_NOT_ELIGIBLE') {
    voucherMsg.value = store.error;
    store.setRef(prevRef);
    c.voucherCode = prevCode;
    await store.loadPreview();
    return;
  }
  appliedVoucher.value = { code, name: `Ưu đãi người quen giới thiệu (${code})` };
  voucherMsg.value = preview.value && preview.value.referral ? `Đã áp dụng mã giới thiệu ${code}: giảm ${fmt(preview.value.referral.referee_bonus_vnd)} vào đơn đầu` : `Đã ghi nhận mã giới thiệu ${code}`;
  save();
}

function removeVoucher() {
  if (appliedVoucher.value?.code?.startsWith('MOVA-')) {
    store.setRef('');
  }
  appliedVoucher.value = null;
  c.voucherCode = '';
  voucherInput.value = '';
  voucherMsg.value = '';
  save();
}

function save() {
  store.persist();
}

async function refresh() {
  await Promise.all([store.loadPreview(), store.loadCapacity()]);
  store.persist();
}

const loadingDates = ref(false);
const firstDateRef = ref(null);
const datePickerActive = ref(false);
const isDateMode = computed(() => Boolean(datePickerActive.value || c.startDate));

async function activateDatePicker() {
  if (loadingDates.value) return;
  datePickerActive.value = true;
  await nextTick();
  const el = firstDateRef.value;
  if (!el) return;
  try {
    el.showPicker?.();
  } catch {
    // Bỏ qua nếu trình duyệt không hỗ trợ showPicker()
  }
}

function onDateBlur() {
  if (!c.startDate) {
    datePickerActive.value = false;
  }
}

const dateSnapNotice = ref('');

async function changeStartDate() {
  dateSnapNotice.value = '';
  const prevSlot = c.slotId;
  if (c.startDate && minSelectableDate.value && c.startDate < minSelectableDate.value) {
    c.startDate = minSelectableDate.value;
    dateSnapNotice.value = `Ngày này chưa khả dụng cho chu kỳ mới; Mova Fresh đã giữ ngày sớm nhất khả dụng (${fmtDay(minSelectableDate.value)}).`;
  }
  loadingDates.value = true;
  const prevZoneId = options.value?.zone_id || '';
  c.optionIndex = 0;
  c.slotId = '';
  store.options = null;
  store.preview = null;
  store.capacity = null;
  try {
    await Promise.all([
      store.loadOptions(),
      loadAvailableDates(c.startDate || null, prevZoneId)
    ]);
    const matchedDay = availDates.value.find((d) => d.delivery_date === c.startDate);
    if (matchedDay && options.value?.options?.length) {
      const optIdx = options.value.options.findIndex((o) => o.preferred_days.includes(matchedDay.day_name));
      if (optIdx >= 0) c.optionIndex = optIdx;
      const openSlots = (matchedDay.slots || []).filter((s) => isSlotSelectable(matchedDay, s, earliestCycleDate.value, occupiedIntervals.value));
      const kept = openSlots.find((s) => s.slot_id === prevSlot);
      if (kept) c.slotId = kept.slot_id;
      else if (openSlots.length) c.slotId = openSlots[0].slot_id;
    } else if (availDates.value.length && options.value?.options?.length) {
      const nextBest = pickEarliestFeasibleDate(availDates.value, earliestCycleDate.value, occupiedIntervals.value);
      if (nextBest) {
        const optIdx = options.value.options.findIndex((o) => o.preferred_days.includes(nextBest.day_name));
        if (optIdx >= 0) c.optionIndex = optIdx;
        const optSlots = options.value.options[c.optionIndex]?.slots || [];
        c.slotId = optSlots.some((s) => s.slot_id === prevSlot) ? prevSlot : nextBest.slot_id;
      }
    } else if (prevSlot && options.value?.options?.[c.optionIndex]?.slots?.some((s) => s.slot_id === prevSlot)) {
      c.slotId = prevSlot;
    }
    autoPick();
    save();
    await refresh();
  } finally {
    loadingDates.value = false;
  }
}

async function pickOption(i) {
  c.optionIndex = i;
  const list = options.value.options[i].slots;
  if (!list.some((s) => s.slot_id === c.slotId)) c.slotId = list.length ? list[0].slot_id : '';
  await refresh();
}

async function pickSlot(id) {
  c.slotId = id;
  await refresh();
}

async function setMethod(m) {
  c.method = m;
  await refresh();
}

function setPack(id) {
  c.packId = id;
  packOrder.value = null;
  save();
}

function autoPick() {
  const o = options.value && options.value.options[c.optionIndex];
  if (o && !o.slots.some((s) => s.slot_id === c.slotId)) c.slotId = o.slots[0].slot_id;
}

async function onCardLinked() {
  linkOpen.value = false;
  store.cardLinkNeeded = false;
  c.method = 'card';
  await refresh();
}

async function onCardUnlinked() {
  linkOpen.value = false;
  store.cardLinkNeeded = true;
  c.method = 'card';
  await refresh();
}

async function buyPack() {
  const o = await store.orderSelectedPack();
  busy.value = false;
  if (o.ok) {
    packOrder.value = o.order;
    message.value = 'Chuyển khoản mua gói bên dưới để đủ tiền tuần 1. Khi tiền về, bạn quay lại bấm "Kích hoạt gói".';
  } else {
    message.value = o.message;
  }
}

async function pay() {
  message.value = '';
  packOrder.value = null;
  phoneNotVerified.value = false;
  busy.value = true;
  // Fresh Credit chưa đủ tuần 1: mua gói trả trước nhỏ nhất đủ phần thiếu trước (chuyển khoản), chưa kích hoạt gói.
  if (payInfo.value.kind === 'buy_pack') return buyPack();
  const r = await store.submitOrder();
  busy.value = false;
  if (r.ok) {
    emit('done');
    return;
  }
  if (['SLOT_FULL', 'CYCLE_FULL', 'SLOT_NOT_AVAILABLE', 'DAY_NOT_AVAILABLE'].includes(r.kind)) {
    c.slotId = '';
    await store.loadOptions();
    autoPick();
    await refresh();
    message.value = r.kind === 'CYCLE_FULL'
      ? 'Năng lực giao của một ngày trong gói vừa hết. Mời chọn ngày hoặc khung giờ khác.'
      : 'Khung giờ bạn chọn vừa kín chỗ. Mời chọn khung giờ khác.';
  } else if (r.kind === 'INSUFFICIENT_CREDIT') {
    // Fresh Credit chưa đủ: tạo lệnh mua Gói Suất ăn trả trước để khách chuyển khoản.
    const o = await store.orderSelectedPack();
    if (o.ok) {
      packOrder.value = o.order;
      message.value = 'Fresh Credit chưa đủ cho tuần đầu. Hãy chuyển khoản mua gói bên dưới, khi tiền về bạn bấm kích hoạt lại.';
    } else {
      message.value = o.message;
    }
  } else if (r.kind === 'AUTH_REQUIRED') {
    message.value = 'Hãy xác thực số điện thoại trước khi trả tiền.';
  } else if (r.kind === 'PHONE_NOT_VERIFIED') {
    // Tài khoản đăng nhập bằng Google chưa có số điện thoại đã xác thực: chỉ dẫn rõ ở mục 2
    phoneNotVerified.value = true;
    c.phoneVerified = false;
    message.value = r.message;
  } else if (r.kind === 'PAYMENT_TOKEN_REQUIRED') {
    store.cardLinkNeeded = true;
    await refresh();
    message.value = '';
  } else {
    message.value = r.message;
  }
}

onMounted(async () => {
  const hadDraftStartDate = Boolean(c.startDate);
  await store.loadOptions();
  // Tự điền thông tin đã có của khách đã đăng nhập (khách vẫn tự do sửa trước khi xác nhận, không tự ghi đè hồ sơ gốc).
  const cust = account.account?.customer;
  if (cust) {
    if (!c.name && cust.name) c.name = cust.name;
    if (!c.street && cust.address) c.street = cust.address;
    if (!c.district && cust.district) c.district = cust.district;
    if (!c.phone && cust.phone) {
      const norm = normalizeContact(cust.phone);
      if (norm && norm.type === 'phone') {
        const sp = splitPhone(norm.value);
        c.phoneDial = sp.dial;
        c.phone = sp.national;
      }
    }
  }
  const contact = normalizeContact(store.contact);
  if (!c.phone && contact && contact.type === 'phone') {
    const sp = splitPhone(contact.value);
    c.phoneDial = sp.dial;
    c.phone = sp.national;
  }
  // Đã xác thực SĐT ở tài khoản (OTP hoặc Zalo Mini App) với đúng số này thì không bắt xác thực lại
  const rawAuthPhone = account.authUser?.phone || (cust?.phone_verified ? cust.phone : '') || '';
  const authNorm = rawAuthPhone ? normalizeContact(rawAuthPhone.startsWith('+') || rawAuthPhone.startsWith('0') ? rawAuthPhone : `+${rawAuthPhone}`) : null;
  if (authNorm && phoneValue.value && authNorm.value === phoneValue.value && (account.authUser?.phone_confirmed_at || cust?.phone_verified)) {
    c.phoneVerified = true;
  }
  if (c.voucherCode) {
    voucherInput.value = c.voucherCode;
    await applyVoucher();
  } else if (store.refCode) {
    voucherInput.value = store.refCode;
    await applyVoucher();
  }
  await loadAvailableDates();
  await syncInitialEarliestDate(hadDraftStartDate);
  await refresh();
  lastReconciledUserId.value = account.authUser?.id || '';
  mountReady.value = true;
});

const mountReady = ref(false);
const lastReconciledUserId = ref('');
const dateReconcileNotice = ref('');
let reconcilingAuthPromise = null;

const baseAvailDates = ref([]);
const availDates = ref([]);
const availDatesMeta = ref({ min_lead_hours: 36 });
const availEarliestCycleDate = ref(null);
const availOccupiedIntervals = ref([]);
const earliestFeasible = computed(() => {
  const source = baseAvailDates.value.length ? baseAvailDates.value : availDates.value;
  return pickEarliestFeasibleDate(source, earliestCycleDate.value, occupiedIntervals.value);
});
const minSelectableDate = computed(() => {
  const source = baseAvailDates.value.length ? baseAvailDates.value : availDates.value;
  return resolveMinDeliveryDate(source, earliestCycleDate.value, occupiedIntervals.value);
});
const dateCardStates = computed(() => {
  const map = {};
  const efDate = earliestFeasible.value?.delivery_date || null;
  for (const d of availDates.value) {
    map[d.delivery_date] = resolveDateCardState(d, earliestCycleDate.value, efDate, occupiedIntervals.value);
  }
  return map;
});

// Tầng 1: tối đa 6 ngày thực sự còn suất (ẩn ngày đã chốt sổ / quá hạn / đã có gói)
const selectableAvailDates = computed(() =>
  availDates.value.filter((d) => dateCardStates.value[d.delivery_date]?.hasAvailable).slice(0, 6)
);
const activeQuickDate = computed(() => {
  const match = selectableAvailDates.value.find((d) => d.delivery_date === c.startDate);
  return match ? match.delivery_date : (selectableAvailDates.value[0]?.delivery_date || '');
});
const activeQuickDay = computed(() =>
  selectableAvailDates.value.find((d) => d.delivery_date === activeQuickDate.value) || null
);
const selectedSlotObj = computed(() => slots.value.find((s) => s.slot_id === c.slotId) || null);

const shortDowOf = (iso) => {
  const parts = fmtDay(iso).split(' ');
  return parts.slice(0, -1).join(' ');
};
const fmtDateOnly = (iso) => formatDdMmYyyy(iso);

async function pickQuickDate(dayObj) {
  const openSlots = (dayObj?.slots || []).filter((s) => isSlotSelectable(dayObj, s, earliestCycleDate.value, occupiedIntervals.value));
  const chosen = openSlots.find((s) => s.slot_id === c.slotId) || openSlots[0];
  if (chosen) await pickAvailableDate(dayObj, chosen);
}

async function reconcileDatesAfterAuthChange(force = false) {
  const uid = account.authUser?.id || '';
  if (!uid) return;
  if (!force && uid === lastReconciledUserId.value) return;
  if (reconcilingAuthPromise) return reconcilingAuthPromise;

  reconcilingAuthPromise = (async () => {
    lastReconciledUserId.value = uid;
    const prevStartDate = c.startDate;
    dateSnapNotice.value = '';
    dateReconcileNotice.value = '';
    availEarliestCycleDate.value = null;
    availOccupiedIntervals.value = [];
    baseAvailDates.value = [];
    store.error = '';
    store.errorCode = '';
    store.errorDetails = null;
    loadingDates.value = true;
    try {
      await store.loadOptions();
      await loadAvailableDates(null, options.value?.zone_id || null);

      const effectiveEarliest = earliestCycleDate.value;
      const effectiveOccupied = occupiedIntervals.value;
      const earliest = earliestFeasible.value;
      const wasMoved =
        Boolean(prevStartDate && isDateCycleBlocked(prevStartDate, effectiveEarliest, effectiveOccupied)) ||
        Boolean(prevStartDate && isDateKnownClosed(baseAvailDates.value, prevStartDate, '', effectiveEarliest, effectiveOccupied));

      if (wasMoved && earliest) {
        c.startDate = earliest.delivery_date;
        if (options.value?.options?.length && earliest.day_name) {
          const idx = options.value.options.findIndex((o) => o.preferred_days.includes(earliest.day_name));
          if (idx >= 0) c.optionIndex = idx;
        }
        const curFirstDate = options.value?.options?.[c.optionIndex]?.first_delivery_date;
        if (curFirstDate !== c.startDate || options.value?.cycle_blocked) {
          await store.loadOptions();
          if (options.value?.options?.length && earliest.day_name) {
            const idx = options.value.options.findIndex((o) => o.preferred_days.includes(earliest.day_name));
            if (idx >= 0) c.optionIndex = idx;
          }
        }
        const openOnEarliest = (earliest.day?.slots || []).filter((s) => isSlotSelectable(earliest.day, s, effectiveEarliest, effectiveOccupied));
        const keptSlot = openOnEarliest.find((s) => s.slot_id === c.slotId);
        c.slotId = keptSlot ? keptSlot.slot_id : earliest.slot_id;

        const blockingIv = effectiveOccupied.find((iv) => hasCycleOverlap([iv], prevStartDate, 4));
        const [by, bm] = String(blockingIv?.start || '').split('-');
        const periodText = by && bm ? `trong tháng ${bm}/${by}` : 'đang hoạt động';
        const ddmmyyyy = formatDdMmYyyy(c.startDate);
        dateReconcileNotice.value = `Tài khoản của bạn đã có gói ${periodText} — Mova Fresh đã tự động chuyển lịch sang ngày sớm nhất khả dụng (${ddmmyyyy}).`;
        account.toast(`Đã tự động chuyển lịch giao sang ${ddmmyyyy}`);
      } else {
        await syncInitialEarliestDate(Boolean(c.startDate));
      }

      syncCustomerFieldsFromAccount();
      const rawAuthPhone = account.authUser?.phone || (account.account?.customer?.phone_verified ? account.account?.customer?.phone : '') || '';
      const authNorm = rawAuthPhone ? normalizeContact(rawAuthPhone.startsWith('+') || rawAuthPhone.startsWith('0') ? rawAuthPhone : `+${rawAuthPhone}`) : null;
      if (authNorm && phoneValue.value && authNorm.value === phoneValue.value) {
        c.phoneVerified = true;
        phoneNotVerified.value = false;
      }
      save();
      await refresh();
    } finally {
      loadingDates.value = false;
      reconcilingAuthPromise = null;
    }
  })();

  return reconcilingAuthPromise;
}

watch(
  () => account.authUser?.id || '',
  (uid) => {
    if (!mountReady.value || !uid) return;
    if (uid !== lastReconciledUserId.value) {
      void reconcileDatesAfterAuthChange(false);
    }
  }
);

async function loadAvailableDates(fromDate = null, fallbackZoneId = null) {
  const zoneId = options.value?.zone_id || fallbackZoneId;
  if (!zoneId) return;
  const r = await api.customer.availableDates(zoneId, 21, fromDate || null);
  if (r.status === 'success' && r.data) {
    const list = (r.data.dates || []).slice(0, 10);
    availDates.value = list;
    if (!fromDate) baseAvailDates.value = list;
    availDatesMeta.value = { min_lead_hours: r.data.min_lead_hours ?? 36 };
    availEarliestCycleDate.value = r.data.earliest_delivery_date || null;
    availOccupiedIntervals.value = Array.isArray(r.data.occupied_intervals) ? r.data.occupied_intervals : [];
  }
}

async function syncInitialEarliestDate(hadDraftStartDate) {
  const earliest = earliestFeasible.value;
  if (!earliest) {
    autoPick();
    return;
  }
  const shouldAutoPickEarliest =
    !hadDraftStartDate ||
    isDateKnownClosed(baseAvailDates.value, c.startDate, '', earliestCycleDate.value, occupiedIntervals.value);

  if (shouldAutoPickEarliest) {
    const needReload = c.startDate !== earliest.delivery_date || Boolean(options.value?.cycle_blocked);
    c.startDate = earliest.delivery_date;
    c.slotId = earliest.slot_id;
    if (needReload) {
      c.optionIndex = 0;
      await store.loadOptions();
    }
    if (options.value?.options?.length && earliest.day_name) {
      const idx = options.value.options.findIndex((o) => o.preferred_days.includes(earliest.day_name));
      if (idx >= 0) c.optionIndex = idx;
    }
    const curOptSlots = options.value?.options?.[c.optionIndex]?.slots || [];
    if (curOptSlots.some((s) => s.slot_id === earliest.slot_id)) {
      c.slotId = earliest.slot_id;
    } else {
      autoPick();
    }
    save();
    return;
  }

  // Nếu khách đã chọn ngày tương lai xa ngoài cửa sổ đầu tiên -> đồng bộ danh sách chọn nhanh xoay quanh ngày đó
  if (c.startDate && !baseAvailDates.value.some((d) => d.delivery_date === c.startDate) && c.startDate > earliest.delivery_date) {
    await loadAvailableDates(c.startDate);
  }

  // Khách đã có ngày tương lai hợp lệ trước đó: giữ nguyên ngày, chỉ đảm bảo khung giờ hợp lệ
  const existingDay = availDates.value.find((d) => d.delivery_date === c.startDate);
  if (existingDay) {
    const curSlotObj = (existingDay.slots || []).find((s) => s.slot_id === c.slotId);
    if (!isSlotSelectable(existingDay, curSlotObj, earliestCycleDate.value, occupiedIntervals.value)) {
      const firstOpen = (existingDay.slots || []).find((s) => isSlotSelectable(existingDay, s, earliestCycleDate.value, occupiedIntervals.value));
      if (firstOpen) c.slotId = firstOpen.slot_id;
    }
    if (options.value?.options?.length) {
      const idx = options.value.options.findIndex((o) => o.preferred_days.includes(existingDay.day_name));
      if (idx >= 0) c.optionIndex = idx;
    }
  }
  autoPick();
}

async function pickAvailableDate(dayObj, slotObj) {
  if (!isSlotSelectable(dayObj, slotObj, earliestCycleDate.value, occupiedIntervals.value) || loadingDates.value) return;
  dateSnapNotice.value = '';
  loadingDates.value = true;
  c.startDate = dayObj.delivery_date;
  c.optionIndex = 0;
  c.slotId = slotObj.slot_id;
  store.options = null;
  store.preview = null;
  store.capacity = null;
  try {
    await store.loadOptions();
    if (options.value?.options?.length) {
      const idx = options.value.options.findIndex((o) => o.preferred_days.includes(dayObj.day_name));
      if (idx >= 0) c.optionIndex = idx;
    }
    c.slotId = slotObj.slot_id;
    save();
    await refresh();
  } finally {
    loadingDates.value = false;
  }
}

watch(() => c.packId, save);

onUnmounted(() => {
  stopOtpTimer();
  stopSmsOtpListener();
});
</script>

<style scoped>
.co { display: grid; gap: 16px; max-width: 760px; margin: 0 auto; width: 100%; min-width: 0; }
.sec { display: grid; gap: 14px; min-width: 0; }
.sec > * { min-width: 0; max-width: 100%; }
.date-field-wrap { position: relative; display: flex; align-items: center; min-width: 0; }
.date-ico-right { position: absolute; right: 14px; color: var(--green-d); display: grid; place-items: center; pointer-events: none; z-index: 2; }
.date-input { color-scheme: light; min-height: 48px; padding-right: 42px; cursor: pointer; }
.date-input::placeholder { font-size: 14.5px; }
.date-field-wrap.is-date-active .date-input { padding-right: 14px; }

.earliest-banner,
.date-reconcile-banner {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border-radius: var(--r-ctl);
  background: var(--green-tint);
  border: 1px solid var(--green-line);
  color: var(--green-dd);
  font-size: 13.5px;
  line-height: 1.4;
}
.earliest-ico { flex-shrink: 0; color: var(--green-d); }

.avail-board { display: grid; gap: 12px; margin-top: 2px; min-width: 0; max-width: 100%; }
.avail-tier-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.avail-board-title { margin: 0; }
.avail-hint-tag {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--green-d);
  background: var(--green-soft);
  padding: 2px 8px;
  border-radius: var(--r-pill);
  white-space: nowrap;
}
.date-pills-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  min-width: 0;
}
.date-pill-btn {
  display: grid;
  gap: 3px;
  text-align: left;
  min-width: 0;
  min-height: 52px;
  padding: 8px 11px;
  border-radius: var(--r-ctl);
  border: 1.5px solid var(--line);
  background: var(--surface-tint);
  color: var(--ink-dark);
  cursor: pointer;
  transition: border-color .15s ease, background-color .15s ease, transform .15s ease;
}
.date-pill-btn:hover:not(:disabled) {
  border-color: var(--green);
  transform: translateY(-1px);
}
.date-pill-btn.is-earliest {
  border-color: var(--green-line);
  background: var(--cream-card);
}
.date-pill-btn.on {
  border: 2px solid var(--green-d);
  background: var(--green-tint);
}
.date-pill-btn:focus-visible {
  outline: 2px solid var(--green-d);
  outline-offset: 2px;
}
.dp-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  min-width: 0;
}
.dp-dow {
  font-size: 12px;
  font-weight: 700;
  color: var(--muted);
  white-space: nowrap;
}
.date-pill-btn.on .dp-dow { color: var(--green-dd); }
.dp-earliest-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 10.5px;
  font-weight: 800;
  color: var(--green-d);
  background: var(--green-soft);
  padding: 1px 6px;
  border-radius: var(--r-pill);
  white-space: nowrap;
}
.dp-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--green-d);
}
.dp-date {
  font-size: 14px;
  font-weight: 800;
  color: var(--ink-dark);
  white-space: nowrap;
}

.slots-tier {
  display: grid;
  gap: 8px;
  min-width: 0;
}
.slots-tier-label { margin: 0; font-size: 13.5px; }
.avail-slots {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  min-width: 0;
}
.avail-slot-btn {
  display: grid;
  gap: 6px;
  align-content: space-between;
  min-width: 0;
  max-width: 100%;
  min-height: 62px;
  padding: 9px 11px;
  border-radius: var(--r-ctl);
  border: 1.5px solid var(--line);
  background: var(--white);
  color: var(--ink-dark);
  text-align: left;
  cursor: pointer;
  transition: border-color .15s ease, background-color .15s ease, transform .15s ease;
}
.avail-slot-btn:hover:not(:disabled) {
  border-color: var(--green);
  transform: translateY(-1px);
}
.avail-slot-btn.on {
  border: 2px solid var(--green-d);
  background: var(--green-tint);
}
.avail-slot-btn.is-disabled {
  background: var(--surface);
  color: var(--muted);
  cursor: not-allowed;
}
.avail-slot-btn:focus-visible {
  outline: 2px solid var(--green-d);
  outline-offset: 2px;
}
.slot-title-line {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.slot-active-check {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--green-d);
  color: var(--text-on-primary);
  flex-shrink: 0;
}
.slot-time-label { font-size: 13px; font-weight: 800; line-height: 1.3; }
.slot-row-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
}
.slot-green-tag {
  font-size: 10.5px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: var(--r-pill);
  background: var(--green-soft);
  color: var(--green-d);
  white-space: nowrap;
}
.slot-right-pill {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  font-size: 11.5px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: var(--r-pill);
  white-space: nowrap;
}
.slot-right-pill.is-open {
  background: var(--green-soft);
  color: var(--green-dd);
}
.slot-right-pill.is-off {
  background: var(--line-2);
  color: var(--muted);
}

.schedule-sync-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border-radius: var(--r-ctl);
  background: var(--surface);
  border: 1px solid var(--line);
  font-size: 13.5px;
  color: var(--ink-2);
  line-height: 1.4;
}
.sync-ico { flex-shrink: 0; color: var(--green-d); }

.freq-chips { display: flex; gap: 10px; flex-wrap: wrap; }
.freq-chip { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; padding: 10px 14px; text-align: left; max-width: 100%; }
.freq-title { font-weight: 700; font-size: 16px; }
.recommend-pill { font-size: 12px; font-weight: 700; background: var(--green-d); color: var(--text-on-primary); padding: 3px 10px; border-radius: 99px; }

.slot-chip { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; text-align: left; width: 100%; min-height: 48px; }
.slot-badge { font-size: 12px; font-weight: 700; background: var(--green-soft); color: var(--green-d); padding: 3px 8px; border-radius: 6px; }

.phone-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; min-width: 0; }
.phone-row .pl-input { flex: 1; min-width: 140px; }
.sm-btn { padding: 8px 12px; font-size: 14px; white-space: nowrap; }
.zalo-btn { background: var(--pay-zalo); border-color: var(--pay-zalo); color: var(--text-on-primary); }
.zalo-btn:hover:not(:disabled) { background: var(--pay-zalo-d); border-color: var(--pay-zalo-d); }
.zalo-phone-consent { margin-top: 8px; display: grid; gap: 8px; justify-items: start; background: var(--pay-zalo-soft); border-color: var(--pay-zalo-line); }
.needs-auth-box { display: grid; gap: 8px; justify-items: start; }
.verified-pill { display: inline-flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 700; color: var(--green-d); background: var(--green-soft); padding: 6px 12px; border-radius: 8px; white-space: nowrap; }
.inline-status { display: inline-flex; align-items: center; gap: 6px; color: var(--green-d); font-weight: 600; }
.verified-pill :deep(svg),
.inline-status :deep(svg),
.fc-enough-badge :deep(svg),
.v-tag :deep(svg),
.terms-toggle-btn :deep(svg),
.legal-badge :deep(svg),
.earliest-ico,
.sync-ico { flex-shrink: 0; display: block; }
.phone-err { margin-top: 4px; font-size: 14px; }

.methods { display: grid; gap: 12px; }
.method { border: 1.5px solid var(--line); border-radius: 16px; overflow: hidden; }
.method.on { border-color: var(--green); }
.m-head { width: 100%; min-height: 60px; display: flex; align-items: center; gap: 12px; background: var(--card); border: 0; padding: 12px 16px; text-align: left; font-size: 17px; font-weight: 700; cursor: pointer; }
.m-title { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.radio { width: 22px; height: 22px; border-radius: 50%; border: 2px solid var(--line); flex-shrink: 0; position: relative; }
.radio.on { border-color: var(--green); }
.radio.on::after { content: ''; position: absolute; inset: 4px; border-radius: 50%; background: var(--green); }
.m-body { padding: 4px 16px 16px; display: grid; gap: 12px; }
.offers { display: grid; gap: 8px; }
.offer { display: grid; grid-template-columns: 1fr auto; column-gap: 12px; text-align: left; min-height: 64px; border: 1.5px solid var(--line); background: var(--card); border-radius: 14px; padding: 10px 14px; }
.offer.on { border-color: var(--green); background: var(--green-soft); }
.offer-n { grid-column: 1 / -1; font-size: 15px; color: var(--muted); }
.offer-get { font-size: 20px; font-weight: 800; }
.offer-pay { font-size: 16px; font-weight: 700; color: var(--orange-ink); align-self: end; }
.fc-summary-box { display: grid; gap: 10px; }
.fc-summary-rows { display: grid; gap: 6px; }
.fc-summary-row { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; font-size: 15px; flex-wrap: wrap; }
.fc-summary-row span { color: var(--ink-2); }
.fc-summary-row b { font-size: 16px; color: var(--green-dd); }
.fc-summary-badge-row { display: flex; justify-content: flex-start; }
.fc-enough-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 700;
  color: var(--green-d);
  background: var(--white);
  border: 1px solid var(--green-line);
  padding: 4px 10px;
  border-radius: 999px;
}

.bank { grid-template-columns: minmax(0, 1fr) 210px; gap: 18px; align-items: start; }
.bank-info { display: grid; gap: 10px; font-size: 15.5px; min-width: 0; }
.bank-amount-row { margin: 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px; }
.bank-info .big { font-size: 22px; color: var(--green-d); }
.bank-sample-card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 10px 12px;
  display: grid;
  gap: 6px;
  font-size: 14px;
}
.bank-sample-card > div { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; flex-wrap: wrap; }
.bank-sample-card span { color: var(--muted); }
.ref { background: var(--butter); padding: 2px 8px; border-radius: 8px; letter-spacing: .04em; }
.partners-strip { display: flex; flex-wrap: wrap; gap: 6px; }
.partner-pill {
  font-size: 12px;
  font-weight: 700;
  color: var(--ink-2);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 999px;
  padding: 4px 10px;
}
.card-link-callout {
  background: var(--amber-soft);
  border: 1px solid var(--amber-line);
  border-radius: 12px;
  padding: 12px 14px;
  display: grid;
  gap: 10px;
  justify-items: start;
}
.card-callout-text { margin: 0; font-size: 14.5px; color: var(--ink); line-height: 1.45; }
.card-linked-bar { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; }
.charges { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
.charges li { display: flex; justify-content: space-between; gap: 10px; min-height: 44px; align-items: center; border-bottom: 1px dashed var(--line); font-size: 16px; }

.unlink-commitment {
  display: flex;
  align-items: center;
  gap: 10px;
  background: var(--green-soft);
  color: var(--green-d);
  padding: 10px 14px;
  border-radius: 12px;
  margin-bottom: 10px;
  font-size: 14px;
}
.c-shield { display: inline-flex; align-items: center; justify-content: center; color: var(--green-d); flex-shrink: 0; }

.voucher-card { padding: 16px; }
.voucher-box { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.voucher-input { flex: 1; min-width: 150px; }
.applied-voucher { display: flex; justify-content: space-between; align-items: center; background: var(--green-soft); color: var(--green-d); padding: 8px 12px; border-radius: 8px; font-size: 15px; font-weight: 700; }
.v-tag { display: inline-flex; align-items: center; gap: 6px; }
.v-amt { font-size: 16px; }
.v-success { color: var(--green-d); font-weight: 600; }
.req { font-weight: 600; color: var(--orange-ink); font-size: 14px; }
.instr { display: flex; align-items: center; gap: 10px; min-height: 48px; padding: 8px 12px; border: 1.5px solid var(--line); border-radius: 12px; margin-bottom: 8px; font-size: 16px; cursor: pointer; }
.instr.on { border-color: var(--green); background: var(--green-soft); }
fieldset.delivery-instruct-wrap { border: 0; padding: 0; margin: 0; display: grid; gap: 4px; min-width: 0; min-inline-size: 0; width: 100%; max-width: 100%; }
.cap-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
.cap-list li { display: flex; justify-content: space-between; gap: 10px; padding: 8px 12px; border-radius: 10px; background: var(--green-soft); font-size: 15px; }
.cap-list li.low { background: var(--butter); }
.cap-list li.full { background: var(--red-soft); color: var(--red); }
.pl-panel.good { background: var(--green-soft); }
.rate-note { font-size: 13px; font-weight: 600; color: var(--green-d); margin-left: 4px; }

.terms-toggle-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  cursor: pointer;
  padding-bottom: 8px;
}
.terms-toggle-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: none;
  border: none;
  color: var(--green-d);
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  padding: 6px 8px;
  min-height: 44px;
}
.terms-collapsible {
  margin-top: 8px;
  padding: 14px;
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: 14px;
}
.legal-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: var(--green-soft);
  color: var(--green-d);
  font-size: 12px;
  font-weight: 800;
  padding: 5px 12px;
  border-radius: 999px;
  margin-bottom: 10px;
}
.legal-list {
  display: grid;
  gap: 10px;
  font-size: 14px;
  line-height: 1.5;
  color: var(--ink);
}

.rules { margin: 0; padding-left: 20px; display: grid; gap: 8px; font-size: 16px; }
.deadlines { list-style: none; margin: 6px 0 0; padding: 0; display: grid; gap: 4px; }
.deadlines li { display: flex; justify-content: space-between; gap: 10px; background: var(--bg); border-radius: 10px; padding: 8px 12px; font-size: 16px; }
.checkbox-stack { display: grid; gap: 8px; margin-top: 10px; }
.agree { display: flex; gap: 12px; align-items: flex-start; min-height: 44px; font-size: 15px; font-weight: 600; cursor: pointer; }
.agree input { width: 22px; height: 22px; accent-color: var(--green); flex-shrink: 0; margin-top: 2px; }

.pay-bar { position: sticky; bottom: 0; background: rgba(249, 247, 236, .97); backdrop-filter: blur(8px); border-top: 1px solid var(--line); margin: 0 -20px; padding: 12px 20px max(12px, var(--zmp-safe-bottom, env(safe-area-inset-bottom, 0px))); display: grid; gap: 8px; z-index: 15; }
.pay-breakdown { display: grid; gap: 4px; }
.pay-line { display: flex; justify-content: space-between; font-size: 14px; }
.pay-line.green { color: var(--green-d); font-weight: 600; }
.pay-sum { display: flex; justify-content: space-between; align-items: baseline; }
.pay-sum small { font-size: 15px; color: var(--muted); }
.pay-sum b { font-size: 24px; }
.need { color: var(--orange-ink); }

/* Inline OTP (thay cho popup modal) */
.inline-otp-box {
  margin-top: var(--mob-gap-submit, 14px);
  padding: 14px 16px;
  border-radius: var(--r-card, 16px);
  background: var(--green-tint);
  border: 1.5px solid var(--green-line);
  display: grid;
  gap: 10px;
}
.inline-otp-label {
  font-size: 14px;
  font-weight: 800;
  color: var(--green-dd);
}
.inline-otp-msg {
  margin: 0;
  font-size: 14px;
  line-height: 1.45;
  color: var(--ink-dark);
}
.inline-otp-input {
  width: 100%;
  min-height: 48px;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0.25em;
  text-align: center;
}
.inline-otp-input::placeholder {
  letter-spacing: normal;
  font-size: 15px;
  font-weight: 500;
}
.inline-otp-err {
  margin: 0;
  font-size: 14px;
}
.inline-otp-actions {
  display: flex;
  align-items: center;
  gap: var(--mob-gap-actions, 12px);
  flex-wrap: wrap;
}
.inline-otp-submit {
  flex: 1 1 160px;
  min-height: var(--touch-min-h, 44px);
}
.inline-otp-resend {
  flex: 0 0 auto;
  min-height: var(--touch-min-h, 44px);
  padding-inline: var(--btn-pad-x, 16px);
}

.legal-link {
  color: var(--green-d);
  text-decoration: underline;
  font-weight: 700;
}
.legal-link:hover {
  color: var(--green);
}

.delivery-instruct-wrap {
  margin-top: 10px;
  display: grid;
  gap: 6px;
}
.custom-instruction-box {
  margin-top: 4px;
  min-width: 0;
  max-width: 100%;
}
.fixed-delivery-reminder {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13.5px;
  color: var(--green-d);
  background: var(--green-soft);
  padding: 10px 14px;
  border-radius: 10px;
  margin: 10px 0 0;
  line-height: 1.45;
}
.inline-icon-top { flex-shrink: 0; display: block; color: var(--green-d); }

.checkout-faqs-section {
  padding: 18px 20px;
}
.faq-accordion-list {
  display: grid;
  gap: 8px;
}
.faq-acc-item {
  border: 1px solid var(--line);
  border-radius: 12px;
  overflow: hidden;
  background: var(--bg);
}
.faq-acc-item.open {
  border-color: var(--green);
  background: var(--white);
}
.faq-acc-header {
  width: 100%;
  min-height: 48px;
  padding: 12px 14px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  background: none;
  border: none;
  cursor: pointer;
  text-align: left;
}
.faq-acc-q {
  font-size: 14px;
  font-weight: 700;
  color: var(--ink);
}
.faq-acc-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--green-d);
  flex-shrink: 0;
}
.faq-acc-body {
  padding: 0 14px 12px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--ink-2);
  border-top: 1px dashed var(--line-2);
}
.faq-acc-body p {
  margin: 6px 0 0;
}

@media (max-width: 768px) {
  .date-pills-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .avail-slots { grid-template-columns: minmax(0, 1fr); }
  .avail-slot-btn { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; min-height: 48px; padding: 9px 11px; gap: 6px 8px; }
  .slot-time-label { white-space: normal; }
  .phone-row .sm-btn { width: 100%; justify-content: center; min-height: 44px; }
  .pay-line, .pay-sum { flex-wrap: wrap; gap: 4px 10px; }
  .cap-list li, .charges li { flex-wrap: wrap; }
  .bank { grid-template-columns: 1fr; justify-items: stretch; }
  .pay-bar { margin: 0 -16px; padding: 10px 16px max(12px, var(--zmp-safe-bottom, env(safe-area-inset-bottom, 0px))); }
  .pay-bar .pl-btn { width: 100%; }
}
</style>
