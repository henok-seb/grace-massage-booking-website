/**
 * Grace Touch Massage - Centralized Notification Message Templates
 * Bilingual (English & Amharic) alerts across email, SMS, and messaging
 */

export const notificationTemplates = {
  BOOKING_CREATED: {
    subject: (b) => b.language === 'am'
      ? `ግሬስ ታች ማሳጅ፡ የቀጠሮ ጥያቄዎ ደርሶናል [${b.reference}]`
      : `Grace Touch Massage: Booking Request Received [${b.reference}]`,
    text: (b) => b.language === 'am' ? `
ውድ ${b.clientName || 'ደንበኛችን'}፣

ግሬስ ታች ማሳጅን ስለመረጡ እናመሰግናለን። የቀጠሮ ጥያቄዎ ደርሶናል!

የቀጠሮ መለያ ቁጥር፡ ${b.reference}
ፓኬጅ፡ ${b.packageTitle} (${b.durationMinutes} ደቂቃ)
ቀን እና ሰዓት፡ ${b.serviceDate} በ${b.serviceTime} ሰዓት (በኢትዮጵያ ሰዓት)
አድራሻ፡ ${b.addressFormatted}${b.subcity ? ` (${b.subcity})` : ''}

የክፍያ ዝርዝር፡
- ጠቅላላ ዋጋ፡ ${b.totalPrice} ብር
- 30% ቅድመ ክፍያ፡ ${b.prepaymentAmount} ብር [ሁኔታ፡ በማጣራት ላይ]
- ቀሪ ሂሳብ፡ ${b.remainingBalance} ብር (ከአገልግሎቱ በኋላ የሚከፈል)
- የክፍያ ዘዴ፡ ${b.paymentMethod?.toUpperCase()} (የግብይት ቁጥር፡ ${b.paymentReference})

የሚቀጥለው እርምጃ፡
የአስተዳደር ቡድናችን ያስገቡትን የ${b.paymentMethod?.toUpperCase()} ክፍያ በ1-2 የስራ ሰዓታት ውስጥ ያጣራል። ቀጠሮዎ እንደተረጋገጠ ወዲያውኑ መልዕክት ይደርስዎታል።

ቀጠሮዎን በማንኛውም ጊዜ ለመመልከት፡
/lookup (መለያ፡ ${b.reference}፣ ስልክ፡ ${b.phone})

ከአክብሮት ጋር፣
ግሬስ ታች ማሳጅ
አዲስ አበባ፣ ኢትዮጵያ
`.trim() : `
Dear ${b.clientName || 'Valued Client'},

Thank you for choosing Grace Touch Massage. We have received your booking request!

Booking Reference: ${b.reference}
Package: ${b.packageTitle} (${b.durationMinutes} minutes)
Date & Time: ${b.serviceDate} at ${b.serviceTime} EAT
Location: ${b.addressFormatted}${b.subcity ? ` (${b.subcity})` : ''}

Financial Summary:
- Total Price: ${b.totalPrice} ETB
- Prepayment Deposit (30%): ${b.prepaymentAmount} ETB [Status: Under Verification]
- Remaining Balance: ${b.remainingBalance} ETB (Due after your session)
- Payment Method: ${b.paymentMethod?.toUpperCase()} (Tx: ${b.paymentReference})

Next Steps:
Our administration will verify your ${b.paymentMethod?.toUpperCase()} transaction within 1-2 business hours. You will receive an immediate confirmation alert once your reservation is officially locked.

View or manage your booking anytime at:
/lookup (Reference: ${b.reference}, Phone: ${b.phone})

Warm regards,
Grace Touch Massage Sanctuary
Addis Ababa, Ethiopia
`.trim(),
    html: (b) => `
<div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #FFFDFE; border: 1px solid #F1D4DF; border-radius: 16px; overflow: hidden;">
  <div style="background: linear-gradient(135deg, #FFF5F8 0%, #FCE4EC 100%); padding: 32px 24px; text-align: center; border-bottom: 2px solid #F8BBD0;">
    <h1 style="color: #B83A63; margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.5px;">Grace Touch Massage</h1>
    <p style="color: #6B6B6B; margin: 8px 0 0 0; font-size: 13px; text-transform: uppercase; letter-spacing: 0.1em;">${b.language === 'am' ? 'የቤት ውስጥ ማሳጅ · አዲስ አበባ' : 'In-Home Therapeutic Wellness · Addis Ababa'}</p>
  </div>
  
  <div style="padding: 32px 28px; color: #2D2D2D; line-height: 1.6;">
    <h2 style="color: #2D2D2D; font-size: 20px; margin-top: 0;">${b.language === 'am' ? 'የቀጠሮ ጥያቄዎ ደርሶናል' : 'Booking Request Received'}</h2>
    <p>${b.language === 'am' ? 'ውድ' : 'Dear'} <strong>${b.clientName || (b.language === 'am' ? 'ደንበኛችን' : 'Valued Client')}</strong>,</p>
    <p>${b.language === 'am' ? 'ግሬስ ታች ማሳጅን ስለመረጡ እናመሰግናለን። የቀጠሮ ጥያቄዎን እና የክፍያ መለያ ቁጥርዎን ተቀብለናል።' : 'Thank you for choosing Grace Touch Massage. We have safely received your reservation request and payment reference.'}</p>
    
    <div style="background: #FFF5F8; border: 1px solid #F8BBD0; border-radius: 12px; padding: 20px; margin: 24px 0;">
      <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
        <tr><td style="padding: 6px 0; color: #6B6B6B;">${b.language === 'am' ? 'የቀጠሮ መለያ ቁጥር፡' : 'Booking Reference:'}</td><td style="padding: 6px 0; font-weight: 700; color: #B83A63; text-align: right;">${b.reference}</td></tr>
        <tr><td style="padding: 6px 0; color: #6B6B6B;">${b.language === 'am' ? 'አገልግሎት፡' : 'Experience:'}</td><td style="padding: 6px 0; font-weight: 600; text-align: right;">${b.packageTitle} (${b.durationMinutes} ${b.language === 'am' ? 'ደቂቃ' : 'min'})</td></tr>
        <tr><td style="padding: 6px 0; color: #6B6B6B;">${b.language === 'am' ? 'ቀን እና ሰዓት፡' : 'Date & Time:'}</td><td style="padding: 6px 0; font-weight: 600; text-align: right;">${b.serviceDate} at ${b.serviceTime} EAT</td></tr>
        <tr><td style="padding: 6px 0; color: #6B6B6B;">${b.language === 'am' ? 'አድራሻ፡' : 'Location:'}</td><td style="padding: 6px 0; text-align: right;">${b.addressFormatted}</td></tr>
        <tr style="border-top: 1px solid #F1D4DF;"><td style="padding: 8px 0 4px 0; color: #6B6B6B;">${b.language === 'am' ? 'ጠቅላላ ዋጋ፡' : 'Total Price:'}</td><td style="padding: 8px 0 4px 0; font-weight: 700; text-align: right;">${b.totalPrice} ${b.language === 'am' ? 'ብር' : 'ETB'}</td></tr>
        <tr><td style="padding: 4px 0; color: #6B6B6B;">${b.language === 'am' ? 'ቅድመ ክፍያ (30%)፡' : 'Prepayment (30%):'}</td><td style="padding: 4px 0; font-weight: 700; color: #B83A63; text-align: right;">${b.prepaymentAmount} ${b.language === 'am' ? 'ብር' : 'ETB'}</td></tr>
        <tr><td style="padding: 4px 0; color: #6B6B6B;">${b.language === 'am' ? 'ቀሪ ሂሳብ፡' : 'Remaining Balance:'}</td><td style="padding: 4px 0; text-align: right;">${b.remainingBalance} ${b.language === 'am' ? 'ብር' : 'ETB'}</td></tr>
      </table>
    </div>

    <p style="font-size: 14px; color: #6B6B6B;"><strong>${b.language === 'am' ? 'ሁኔታ፡' : 'Status:'}</strong> <span style="background: #FFF8E1; color: #F57F17; padding: 3px 8px; border-radius: 6px; font-weight: 600; font-size: 12px;">${b.language === 'am' ? 'ክፍያ በማጣራት ላይ' : 'PENDING PAYMENT VERIFICATION'}</span></p>
    
    <div style="margin-top: 28px; text-align: center;">
      <a href="${b.lookupUrl || '/lookup'}" style="display: inline-block; background: #E75480; color: #FFFFFF; text-decoration: none; padding: 12px 28px; border-radius: 24px; font-weight: 600; font-size: 14px;">${b.language === 'am' ? 'የቀጠሮዬን ሁኔታ ተመልከት &rarr;' : 'Manage My Booking &rarr;'}</a>
    </div>
  </div>
  <div style="background: #FAF8F9; padding: 16px 24px; text-align: center; font-size: 12px; color: #9E9E9E; border-top: 1px solid #F1D4DF;">
    Grace Touch Massage · Addis Ababa, Ethiopia
  </div>
</div>
`
  },

  PAYMENT_VERIFIED: {
    subject: (b) => b.language === 'am'
      ? `ቀጠሮዎ ተረጋግጧል! ግሬስ ታች ማሳጅ [${b.reference}]`
      : `Booking Confirmed! Grace Touch Massage [${b.reference}]`,
    text: (b) => b.language === 'am' ? `
ውድ ${b.clientName || 'ደንበኛችን'}፣

መልካም ዜና! ያስገቡት የ${b.prepaymentAmount} ብር ቅድመ ክፍያ በተሳካ ሁኔታ ተረጋግጧል። ቀጠሮዎ በይፋ ተይዟል!

የቀጠሮ መለያ ቁጥር፡ ${b.reference}
ፓኬጅ፡ ${b.packageTitle}
ቀን እና ሰዓት፡ ${b.serviceDate} በ${b.serviceTime} ሰዓት
አድራሻ፡ ${b.addressFormatted}
ቀሪ ሂሳብ፡ ${b.remainingBalance} ብር (ከአገልግሎቱ በኋላ የሚከፈል)

ለቤት ውስጥ አገልግሎቱ ምን ማዘጋጀት አለብዎት፡
- ለተንቀሳቃሽ የማሳጅ አልጋችን የሚሆን በግምት 2 በ 3 ሜትር ክፍት ቦታ።
- እንደ ምርጫዎ የተስተካከለ የክፍል ሙቀት።
- ባለሙያዋ ንጹህ ፎጣዎችን፣ የተፈጥሮ ዘይቶችን እና የሚያረጋጋ ሙዚቃ ይዛ ትመጣለች።

ከአክብሮት ጋር፣
ግሬስ ታች ማሳጅ
`.trim() : `
Dear ${b.clientName || 'Valued Client'},

Wonderful news! Your prepayment deposit of ${b.prepaymentAmount} ETB has been successfully verified. Your booking is now CONFIRMED!

Booking Reference: ${b.reference}
Package: ${b.packageTitle}
Date & Time: ${b.serviceDate} at ${b.serviceTime} EAT
Location: ${b.addressFormatted}
Remaining Balance: ${b.remainingBalance} ETB (Due upon session completion)

What to prepare for your in-home experience:
- A comfortable space of approximately 2x3 meters for our professional massage table.
- Room temperature set to your preference.
- Our certified female therapist provides sanitized linens, organic essential oils, and calming music.

Need to reschedule or cancel? You can manage your booking at /lookup.
Note: Full refund is available within 8 working hours of making the reservation.

Warm regards,
Grace Touch Massage Sanctuary
`.trim(),
    html: (b) => `
<div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #FFFDFE; border: 1px solid #F1D4DF; border-radius: 16px; overflow: hidden;">
  <div style="background: linear-gradient(135deg, #E8F5E9 0%, #C8E6C9 100%); padding: 32px 24px; text-align: center; border-bottom: 2px solid #A5D6A7;">
    <div style="font-size: 13px; color: #2E7D32; text-transform: uppercase; letter-spacing: 0.1em; font-weight: 700; margin-bottom: 6px;">Grace Touch Massage</div>
    <h1 style="color: #1B5E20; margin: 0; font-size: 24px; font-weight: 700;">${b.language === 'am' ? 'ቀጠሮዎ ተረጋግጧል!' : 'Booking Confirmed!'}</h1>
  </div>
  
  <div style="padding: 32px 28px; color: #2D2D2D; line-height: 1.6;">
    <p>${b.language === 'am' ? 'ውድ' : 'Dear'} <strong>${b.clientName || (b.language === 'am' ? 'ደንበኛችን' : 'Valued Client')}</strong>,</p>
    <p>${b.language === 'am' ? `የ${b.prepaymentAmount} ብር ቅድመ ክፍያዎ ተረጋግጧል። በ${b.serviceDate} በ${b.serviceTime} ሰዓት ልናገለግልዎ ዝግጁ ነን።` : `Your deposit of <strong>${b.prepaymentAmount} ETB</strong> has been verified. We are delighted to look after your wellness on <strong>${b.serviceDate} at ${b.serviceTime} EAT</strong>.`}</p>
    
    <div style="background: #F1F8E9; border: 1px solid #C5E1A5; border-radius: 12px; padding: 20px; margin: 24px 0;">
      <h3 style="margin-top: 0; color: #2E7D32; font-size: 15px;">${b.language === 'am' ? 'የቀጠሮ ዝርዝር' : 'Appointment Details'}</h3>
      <p style="margin: 4px 0; font-size: 14px;"><strong>${b.language === 'am' ? 'መለያ ቁጥር፡' : 'Reference:'}</strong> ${b.reference}</p>
      <p style="margin: 4px 0; font-size: 14px;"><strong>${b.language === 'am' ? 'አገልግሎት፡' : 'Experience:'}</strong> ${b.packageTitle}</p>
      <p style="margin: 4px 0; font-size: 14px;"><strong>${b.language === 'am' ? 'አድራሻ፡' : 'Address:'}</strong> ${b.addressFormatted}</p>
      <p style="margin: 4px 0; font-size: 14px;"><strong>${b.language === 'am' ? 'ቀሪ ሂሳብ፡' : 'Remaining Balance:'}</strong> ${b.remainingBalance} ${b.language === 'am' ? 'ብር' : 'ETB'}</p>
    </div>

    <div style="margin-top: 28px; text-align: center;">
      <a href="${b.lookupUrl || '/lookup'}" style="display: inline-block; background: #2E7D32; color: #FFFFFF; text-decoration: none; padding: 12px 28px; border-radius: 24px; font-weight: 600; font-size: 14px;">${b.language === 'am' ? 'የቀጠሮዬን ሁኔታ ተመልከት &rarr;' : 'View Calendar &amp; Details &rarr;'}</a>
    </div>
  </div>
  <div style="background: #FAF8F9; padding: 16px 24px; text-align: center; font-size: 12px; color: #9E9E9E; border-top: 1px solid #F1D4DF;">
    Grace Touch Massage · In-Home Spa Wellness
  </div>
</div>
`
  },

  PAYMENT_REJECTED: {
    subject: (b) => b.language === 'am'
      ? `የክፍያ ማጣራት ማስታወቂያ፡ ግሬስ ታች ማሳጅ [${b.reference}]`
      : `Payment Verification Update: Grace Touch Massage [${b.reference}]`,
    text: (b) => b.language === 'am' ? `
ውድ ${b.clientName || 'ደንበኛችን'}፣

ለቀጠሮ ${b.reference} ያስገቡትን የቅድመ ክፍያ ግብይት ማረጋገጥ አልቻልንም።
ምክንያት፡ ${b.rejectionReason || 'የግብይት መለያ ቁጥሩ ከባንክ መዝገብ ጋር አልተዛመደም።'}

እባክዎ መረጃዎን ይመርምሩ ወይም በስልክ ቁጥር 0911 23 45 67 ያነጋግሩን።
`.trim() : `
Dear ${b.clientName || 'Valued Client'},

We were unable to verify your prepayment transaction for booking ${b.reference}.

Reason: ${b.rejectionReason || 'The transaction reference could not be matched with our banking records.'}

Payment Details Submitted:
- Method: ${b.paymentMethod?.toUpperCase()}
- Reference: ${b.paymentReference}
- Required Prepayment: ${b.prepaymentAmount} ETB

Phone: +251 911 234 567
Support: support@gracetouchmassage.et
`.trim(),
    html: (b) => `
<div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #FFFDFE; border: 1px solid #FFCDD2; border-radius: 16px; overflow: hidden;">
  <div style="background: #FFEBEE; padding: 32px 24px; text-align: center; border-bottom: 2px solid #EF9A9A;">
    <h1 style="color: #C62828; margin: 0; font-size: 22px;">${b.language === 'am' ? 'የክፍያ ማጣራት ማስታወቂያ' : 'Payment Verification Notice'}</h1>
  </div>
  <div style="padding: 32px 28px; color: #2D2D2D; line-height: 1.6;">
    <p>${b.language === 'am' ? 'ውድ' : 'Dear'} <strong>${b.clientName || (b.language === 'am' ? 'ደንበኛችን' : 'Valued Client')}</strong>,</p>
    <p>${b.language === 'am' ? `ለቀጠሮ <strong>${b.reference}</strong> ያስገቡትን ቅድመ ክፍያ ማረጋገጥ አልቻልንም።` : `We were unable to verify the prepayment deposit for booking <strong>${b.reference}</strong>.`}</p>
    <div style="background: #FFF5F5; border-left: 4px solid #C62828; padding: 16px; margin: 20px 0;">
      <p style="margin: 0; font-size: 14px; color: #C62828;"><strong>${b.language === 'am' ? 'ምክንያት፡' : 'Reason:'}</strong> ${b.rejectionReason || (b.language === 'am' ? 'የግብይት መለያ ቁጥሩ አልተዛመደም' : 'Transaction record not found or mismatched.')}</p>
    </div>
  </div>
</div>
`
  },

  BOOKING_CANCELLED: {
    subject: (b) => b.language === 'am'
      ? `ቀጠሮ ተሰርዟል፡ ግሬስ ታች ማሳጅ [${b.reference}]`
      : `Booking Cancelled: Grace Touch Massage [${b.reference}]`,
    text: (b) => b.language === 'am' ? `
ውድ ${b.clientName || 'ደንበኛችን'}፣

ለ${b.serviceDate} በ${b.serviceTime} ሰዓት የነበረዎት ቀጠሮ (${b.reference}) ተሰርዟል።

${b.eligibleForRefund
  ? `በ8 የስራ ሰዓታት የእፎይታ ጊዜ ውስጥ ስለሰረዙ የ${b.prepaymentAmount} ብር ቅድመ ክፍያዎ ተመላሽ ይደረጋል። ቡድናችን ወደ ${b.paymentMethod?.toUpperCase()} ሂሳብዎ በቅርቡ ይመልሳል።`
  : `ከ8 የስራ ሰዓታት የእፎይታ ጊዜ በኋላ በመሰረዙ ምክንያት ቅድመ ክፍያው ተመላሽ አይሆንም።`}

ስለተረዱን እናመሰግናለን።
ግሬስ ታች ማሳጅ
`.trim() : `
Dear ${b.clientName || 'Valued Client'},

Your booking ${b.reference} for ${b.serviceDate} at ${b.serviceTime} EAT has been cancelled.

${b.eligibleForRefund
  ? `Because you cancelled within the 8 working-hour window, your prepayment of ${b.prepaymentAmount} ETB is queued for refund. Our team will return the deposit to your original ${b.paymentMethod?.toUpperCase()} account shortly.`
  : `As per policy, cancellations made after the 8 working-hour window are not eligible for deposit refunds.`}

Thank you for your understanding.

Grace Touch Massage Sanctuary
`.trim(),
    html: (b) => `
<div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #FFFDFE; border: 1px solid #F1D4DF; border-radius: 16px; overflow: hidden;">
  <div style="background: #FFF5F8; padding: 32px 24px; text-align: center; border-bottom: 2px solid #F8BBD0;">
    <h1 style="color: #B83A63; margin: 0; font-size: 22px;">${b.language === 'am' ? 'ቀጠሮ ተሰርዟል' : 'Booking Cancelled'}</h1>
    <p style="color: #6B6B6B; margin: 8px 0 0 0; font-size: 14px;">Reference: ${b.reference}</p>
  </div>
  <div style="padding: 32px 28px; color: #2D2D2D; line-height: 1.6;">
    <p>${b.language === 'am' ? 'ውድ' : 'Dear'} <strong>${b.clientName || (b.language === 'am' ? 'ደንበኛችን' : 'Valued Client')}</strong>,</p>
    <p>${b.language === 'am' ? `በ${b.serviceDate} በ${b.serviceTime} ሰዓት የነበረዎት ቀጠሮ ተሰርዟል።` : `Your appointment on <strong>${b.serviceDate} at ${b.serviceTime} EAT</strong> has been cancelled.`}</p>
  </div>
</div>
`
  },

  REFUND_COMPLETED: {
    subject: (b) => b.language === 'am'
      ? `የክፍያ ተመላሽ ተጠናቋል፡ ግሬስ ታች ማሳጅ [${b.reference}]`
      : `Refund Completed: Grace Touch Massage [${b.reference}]`,
    text: (b) => b.language === 'am' ? `
ውድ ${b.clientName || 'ደንበኛችን'}፣

ለቀጠሮ ${b.reference} የነበረው የቅድመ ክፍያ ተመላሽ ተጠናቋል።

የተመለሰው ገንዘብ መጠን፡ ${b.prepaymentAmount} ብር
የክፍያ ዘዴ፡ ${b.paymentMethod?.toUpperCase()}
ማስታወሻ / መለያ፡ ${b.refundNotes || 'ወደ ደንበኛ ሂሳብ ተላልፏል'}

ግሬስ ታች ማሳጅን ስለመረጡ እናመሰግናለን። ወደፊት እንደገና እንደምናገለግልዎ ተስፋ እናደርጋለን!
`.trim() : `
Dear ${b.clientName || 'Valued Client'},

Your prepayment refund for booking ${b.reference} has been completed.

Amount Refunded: ${b.prepaymentAmount} ETB
Method: ${b.paymentMethod?.toUpperCase()}
Notes / Transaction: ${b.refundNotes || 'Refund transfer issued to client account'}

Thank you for choosing Grace Touch Massage. We look forward to welcoming you in the future!

Grace Touch Massage Sanctuary
`.trim(),
    html: (b) => `
<div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #FFFDFE; border: 1px solid #F1D4DF; border-radius: 16px; overflow: hidden;">
  <div style="background: #E8F5E9; padding: 32px 24px; text-align: center; border-bottom: 2px solid #A5D6A7;">
    <h1 style="color: #2E7D32; margin: 0; font-size: 22px;">${b.language === 'am' ? 'የክፍያ ተመላሽ ተጠናቋል' : 'Refund Completed'}</h1>
  </div>
  <div style="padding: 32px 28px; color: #2D2D2D; line-height: 1.6;">
    <p>${b.language === 'am' ? 'ውድ' : 'Dear'} <strong>${b.clientName || (b.language === 'am' ? 'ደንበኛችን' : 'Valued Client')}</strong>,</p>
    <p>${b.language === 'am' ? `ለቀጠሮ <strong>${b.reference}</strong> የ${b.prepaymentAmount} ብር ተመላሽ ክፍያ ተላልፏል።` : `Your prepayment refund of <strong>${b.prepaymentAmount} ETB</strong> for booking <strong>${b.reference}</strong> has been transferred.`}</p>
  </div>
</div>
`
  },

  REMINDER_24H: {
    subject: (b) => b.language === 'am'
      ? `የቀጠሮ ማስታወሻ፡ ነገ በ${b.serviceTime} ሰዓት [${b.reference}]`
      : `Reminder: Your Massage is Tomorrow at ${b.serviceTime} EAT [${b.reference}]`,
    text: (b) => b.language === 'am' ? `
ውድ ${b.clientName || 'ደንበኛችን'}፣

ይህ የነገው የቤት ውስጥ ማሳጅ ቀጠሮዎ አጭር ማስታወሻ ነው!

የቀጠሮ ዝርዝር፡
- ቀን፡ ${b.serviceDate}
- ሰዓት፡ ${b.serviceTime} ሰዓት (በኢትዮጵያ ሰዓት)
- አገልግሎት፡ ${b.packageTitle} (${b.durationMinutes} ደቂቃ)
- አድራሻ፡ ${b.addressFormatted}
- ቀሪ ሂሳብ፡ ${b.remainingBalance} ብር

የባለሙያዋ መድረሻ፡
ባለሙያዋ ዘመናዊ አልጋ እና ንጹህ እቃዎችን ለማዘጋጀት ከ10-15 ደቂቃ አስቀድማ ትደርሳለች።

በጉጉት እንጠብቅዎታለን!
ግሬስ ታች ማሳጅ
`.trim() : `
Dear ${b.clientName || 'Valued Client'},

This is a gentle reminder of your upcoming Grace Touch in-home massage tomorrow!

Appointment Details:
- Date: ${b.serviceDate}
- Time: ${b.serviceTime} EAT
- Service: ${b.packageTitle} (${b.durationMinutes} minutes)
- Location: ${b.addressFormatted}
- Remaining Balance: ${b.remainingBalance} ETB (Payable after treatment)

Therapist Arrival:
Our certified female therapist will arrive 10-15 minutes early to assemble the massage sanctuary with sanitized linens and heated oils.

We look forward to giving you a wonderful, relaxing experience!

Grace Touch Massage
`.trim(),
    html: (b) => `
<div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #FFFDFE; border: 1px solid #F1D4DF; border-radius: 16px; overflow: hidden;">
  <div style="background: linear-gradient(135deg, #FFF5F8 0%, #FCE4EC 100%); padding: 32px 24px; text-align: center; border-bottom: 2px solid #F8BBD0;">
    <h1 style="color: #B83A63; margin: 0; font-size: 22px;">${b.language === 'am' ? 'የነገው የቀጠሮ ማስታወሻ' : "Tomorrow's Appointment Reminder"}</h1>
    <p style="color: #6B6B6B; margin: 8px 0 0 0; font-size: 14px;">${b.serviceDate} at ${b.serviceTime} EAT</p>
  </div>
  <div style="padding: 32px 28px; color: #2D2D2D; line-height: 1.6;">
    <p>${b.language === 'am' ? 'ውድ' : 'Dear'} <strong>${b.clientName || (b.language === 'am' ? 'ደንበኛችን' : 'Valued Client')}</strong>,</p>
    <p>${b.language === 'am' ? `ነገ ለ<strong>${b.packageTitle}</strong> ክፍለ ጊዜዎ ልንጎበኝዎት በጉጉት እንጠብቃለን።` : `We are delighted to visit you tomorrow for your <strong>${b.packageTitle}</strong>.`}</p>
  </div>
</div>
`
  }
};
