import { Hono } from 'hono';
import { handle } from 'hono/cloudflare-pages';

type Bindings = {
  GMAIL_CLIENT_ID: string;
  GMAIL_CLIENT_SECRET: string;
  GMAIL_REFRESH_TOKEN: string;
};

// 투명 트래킹 픽셀 이미지 (1x1 PNG)
const TRACKING_PIXEL = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
  0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89, 0x00, 0x00, 0x00,
  0x0a, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
  0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00, 0x00, 0x00, 0x00, 0x49,
  0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82
]);

const app = new Hono<{ Bindings: Bindings }>().basePath('/api');

app.get('/', (c) => c.json({ message: 'Gmail API Backend is active' }));

// 이메일 오픈 추적 엔드포인트
app.get('/track', (c) => {
  const course = c.req.query('course');
  if (course) {
    console.log(`[Email Open] ${course} 담당자가 메일을 열었습니다!`);
  }
  
  return new Response(TRACKING_PIXEL, {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    },
  });
});

app.post('/send-email', async (c) => {
  const { to, courseName, templateType } = await c.req.json(); // courseName 추가 수신

  if (!to || !courseName) {
    return c.json({ error: 'Missing required fields' }, 400);
  }

  const { GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN } = c.env;

  if (!GMAIL_CLIENT_ID || !GMAIL_CLIENT_SECRET || !GMAIL_REFRESH_TOKEN) {
    return c.json({ error: 'Server misconfiguration: Missing Gmail credentials' }, 500);
  }

  try {
    // 1. Refresh Token으로 Access Token 발급
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: GMAIL_CLIENT_ID,
        client_secret: GMAIL_CLIENT_SECRET,
        refresh_token: GMAIL_REFRESH_TOKEN,
        grant_type: 'refresh_token',
      }),
    });

    const tokenData = await tokenResponse.json() as any;
    if (!tokenResponse.ok || !tokenData.access_token) {
      throw new Error('Failed to refresh access token');
    }
    const accessToken = tokenData.access_token;
    
    // 트래킹 픽셀 URL 생성
    const baseUrl = new URL(c.req.url).origin;
    const trackingUrl = `${baseUrl}/api/track?course=${encodeURIComponent(courseName || 'Unknown')}`;
    const trackingHtml = `<img src="${trackingUrl}" width="1" height="1" style="display:none;" alt="" />`;
    
    // 템플릿 선택 로직
    let subject = '';
    let emailBody = '';
    let attachmentPath = '/static/files/contract.docx'; // 기본 첨부파일 (필요시 변경 가능)

    if (templateType === 'erp') {
      // ERP 제안 템플릿 (임시 내용)
      subject = `[티샷] ${courseName} 귀사에 최적화된 ERP 시스템을 제안합니다.`;
      emailBody = `
        <div style="font-family: 'Apple SD Gothic Neo', sans-serif; color: #333; line-height: 1.6; max-width: 800px; margin: 0 auto;">
          <h2 style="color: #059669;">티샷 ERP 시스템 도입 제안서</h2>
          <p>안녕하세요, ${courseName} 담당자님.</p>
          <p>골프장 운영 효율을 극대화할 수 있는 티샷 ERP 솔루션을 소개합니다.</p>
          <br/>
          <p>(ERP 제안 내용은 추후 업데이트 예정입니다.)</p>
          <br/>
          <p>감사합니다.<br/>골프친구, 티샷 드림</p>
          ${trackingHtml}
        </div>
      `;
    } else {
      // 기본값: 로그인 유도 템플릿 (기존 내용)
      subject = `[티샷] ${courseName} 골프장 전용 관리자 페이지 제안드립니다.`;
      const bannerUrl = "https://www.genspark.ai/api/files/s/cQTKRuyB";
      emailBody = `
        <div style="font-family: 'Apple SD Gothic Neo', sans-serif; color: #333; line-height: 1.6; max-width: 800px; margin: 0 auto;">
          <!-- 상단 배너 이미지 -->
          <div style="margin-bottom: 30px;">
             <img src="${bannerUrl}" alt="티샷 골프장 관리자 서비스" style="max-width: 100%; height: auto; border: 1px solid #eee;" />
          </div>
  
          <div style="padding: 0 10px;">
            <p style="font-size: 16px; margin-bottom: 5px;">안녕하세요.</p>
            <p style="font-size: 16px; margin-top: 0;"><strong>"골프친구, 티샷" CEO 정봉훈입니다.</strong></p>
            <br/>
            
            <p>귀 골프장의 홍보 및 운영업무를 보다 간편하게 관리하실 수 있도록<br/>
            티샷에서는 골프장 전용 관리자페이지를 <strong>무료로 제공</strong>하고 있습니다.</p>
            <br/>
  
            <!-- Admin 정보 박스 -->
            <div style="background-color: #f8f9fa; padding: 25px; border-radius: 8px; border: 1px solid #e9ecef; margin: 20px 0;">
              <p style="font-size: 16px; margin: 0 0 15px 0; color: #2563eb; font-weight: bold;">
                ▶ ${courseName} Admin 바로가기 
                <a href="https://부킹관리자.com" style="color: #2563eb; text-decoration: underline; margin-left: 5px;">(링크 : https://부킹관리자.com)</a>
              </p>
              
              <ul style="list-style: none; padding: 0; margin: 0;">
                 <li style="margin-bottom: 10px; font-size: 15px;">
                   1. ID : <strong style="background-color: #fef08a; padding: 2px 5px;">citypark</strong> &nbsp;/&nbsp; Pass : <strong style="background-color: #fef08a; padding: 2px 5px;">7818#@</strong>
                 </li>
                 <li style="font-size: 14px; color: #4b5563;">
                   2. Admin 접속 후, 담당자 정보를 남겨주시면 소통은 단톡방으로 빠르게 도와드립니다.
                 </li>
              </ul>
            </div>
  
            <!-- 기능 소개 -->
            <div style="margin-top: 30px;">
              <h3 style="color: #111; font-size: 16px; margin-bottom: 10px;">[지금 가능한 기능]</h3>
              <ul style="margin-top: 5px; padding-left: 20px; color: #555;">
                <li>이벤트 및 그린피 할인 등록</li>
                <li>티샷회원 20만명 대상 홍보</li>
                <li>티샷의 공식 SNS 채널 노출</li>
              </ul>
            </div>
  
            <div style="margin-top: 25px;">
              <h3 style="color: #111; font-size: 16px; margin-bottom: 10px;">[부킹, 운영관리]</h3>
              <ul style="margin-top: 5px; padding-left: 20px; color: #555;">
                <li>실시간 ERP 연동 및 예약관리</li>
                <li>(모바일 앱을 통한) 연단체, 이벤트 예약관리</li>
                <li>언제든 수정, 삭제 가능</li>
              </ul>
            </div>
  
            <p style="margin-top: 35px;">
              <a href="#" style="color: #2563eb; text-decoration: none; font-weight: bold; font-size: 16px;">▶ 회사소개 및 서비스 가이드</a>
            </p>
            <br/>
  
            <p style="background-color: #fffbeb; padding: 15px; border-radius: 6px; border-left: 4px solid #f59e0b; color: #92400e; font-size: 14px;">
              * Admin 접속 후 담당자 이름과 휴대폰을 입력하시면 감사의 의미로<br/>
              <strong>스타벅스 쿠폰</strong>을 드리고 있습니다.
            </p>
            <br/>
            
            <p style="margin-top: 20px;">감사합니다.<br/>
            골프친구, 티샷 드림</p>
          </div>
          
          <!-- 하단 트래킹 픽셀 -->
          ${trackingHtml}
        </div>
      `;
    }

    // 2. 첨부파일(계약서) 가져오기
    // 현재 실행 중인 호스트 주소를 동적으로 파악하거나, 절대 경로 사용
    // 로컬 개발 환경과 배포 환경을 모두 고려하여 fetch로 파일 내용을 가져옴
    const fileUrl = baseUrl + attachmentPath;
    const fileResponse = await fetch(fileUrl);
    
    let fileBase64 = '';
    if (fileResponse.ok) {
      const fileBuffer = await fileResponse.arrayBuffer();
      // Buffer는 Node 환경이므로 Uint8Array 사용
      let binary = '';
      const bytes = new Uint8Array(fileBuffer);
      const len = bytes.byteLength;
      for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      fileBase64 = btoa(binary);
    } else {
      console.warn('첨부파일을 찾을 수 없습니다:', fileUrl);
    }

    // 3. MIME Multi-part 이메일 구성
    const boundary = "boundary_123456789";
    const attachmentName = "골프예약 대행계약서_(주)에이치비엠피.docx";
    
    // 제목 한글 인코딩
    const encodedSubject = `=?utf-8?B?${btoa(unescape(encodeURIComponent(subject)))}?=`;
    // 파일명 한글 인코딩
    const encodedFilename = `=?utf-8?B?${btoa(unescape(encodeURIComponent(attachmentName)))}?=`;

    const messageParts = [
      `To: ${to}`,
      `Subject: ${encodedSubject}`,
      `Content-Type: multipart/mixed; boundary="${boundary}"`,
      `MIME-Version: 1.0`,
      ``,
      `--${boundary}`,
      `Content-Type: text/html; charset=utf-8`,
      `Content-Transfer-Encoding: base64`,
      ``,
      `${btoa(unescape(encodeURIComponent(emailBody)))}`, // HTML 본문 (트래킹 포함)
      ``
    ];

    // 파일이 성공적으로 로드된 경우에만 첨부
    if (fileBase64) {
      messageParts.push(
        `--${boundary}`,
        `Content-Type: application/vnd.openxmlformats-officedocument.wordprocessingml.document; name="${encodedFilename}"`,
        `Content-Disposition: attachment; filename="${encodedFilename}"`,
        `Content-Transfer-Encoding: base64`,
        ``,
        fileBase64, // 파일 데이터
        ``
      );
    }

    messageParts.push(`--${boundary}--`);

    const rawMessage = messageParts.join('\r\n');

    // 4. Base64URL Encoding (Gmail API 규격)
    const encodedEmail = btoa(unescape(encodeURIComponent(rawMessage)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, ''); // 패딩 제거 안 해도 되지만 하는 게 안전

    // 5. 발송
    const sendResponse = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ raw: encodedEmail }),
    });

    const sendData = await sendResponse.json();

    if (!sendResponse.ok) {
      throw new Error(JSON.stringify(sendData));
    }

    return c.json({ success: true, id: sendData.id });

  } catch (error: any) {
    console.error(error);
    return c.json({ error: error.message }, 500);
  }
});

export const onRequest = handle(app);
