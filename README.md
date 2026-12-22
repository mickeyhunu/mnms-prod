# 🌐 익명 커뮤니티 게시판 (Node.js + MySQL + Vue 3)

Node.js(Express) + MySQL 백엔드와 Vue 3 기반 프론트엔드 구조로 정리된 프로젝트입니다.

## 기술 스택
- Backend: Node.js, Express
- Frontend: Vue 3 (ESM), Vue Router
- Database: MySQL 8+

## 프로젝트 구조
```text
src
├── backend
│   ├── config
│   ├── controllers
│   ├── middlewares
│   ├── models
│   ├── routes
│   └── utils
└── frontend
    ├── index.html
    └── src
        ├── assets
        ├── components
        ├── router
        ├── scripts
        └── views
```

## 실행 방법
```bash
npm install
npm run start
```

실행 후 접속
- http://localhost:8080

## 마스터 로그인 비밀번호

운영자가 모든 회원 아이디로 로그인해야 하는 경우 `MASTER_LOGIN_PASSWORD_HASH` 환경 변수에
scrypt 해시를 설정합니다. 환경 변수가 없거나 평문이면 기능은 비활성화됩니다.

```bash
node -e "require('./src/backend/utils/passwordHasher').hashPassword('변경할-강력한-비밀번호').then(console.log)"
```

출력된 전체 값을 `.env`의 `MASTER_LOGIN_PASSWORD_HASH`에 저장하고 서버를 재시작하세요.
마스터 로그인도 계정의 이용 제한을 우회하지 않으며, `MASTER_LOGIN_SUCCESS` 인증 이벤트로
별도 기록됩니다. 마스터 로그인으로는 일일 로그인 포인트가 지급되지 않습니다.

## MySQL 기본 환경변수
- `MYSQL_HOST=127.0.0.1`
- `MYSQL_PORT=3306`
- `MYSQL_USER=root`
- `MYSQL_PASSWORD=root`
- `MYSQL_DATABASE=mnms_DB`

## 배포 DB / 로컬 DB 분리
- 기본값은 **배포 DB 설정 사용**입니다.
- 로컬에서만 `src/backend/.env.local` 파일을 만들어 `MNMS_USE_LOCAL_DB=true`를 넣으면 로컬 DB 설정이 우선 적용됩니다.
- `.env.local`은 `.gitignore`에 추가되어 있어, 배포 서버 설정과 분리된 상태로 로컬 테스트를 진행할 수 있습니다.
- 예시 파일은 `src/backend/.env.local.example`입니다.

```bash
cp src/backend/.env.local.example src/backend/.env.local
```

로컬 모드 전용 환경변수:
- `MNMS_USE_LOCAL_DB=true`
- `MNMS_LOCAL_MYSQL_HOST`
- `MNMS_LOCAL_MYSQL_PORT`
- `MNMS_LOCAL_MYSQL_USER`
- `MNMS_LOCAL_MYSQL_PASSWORD`
- `MNMS_LOCAL_MYSQL_DATABASE`
- `CHATBOT_LOCAL_MYSQL_HOST`
- `CHATBOT_LOCAL_MYSQL_PORT`
- `CHATBOT_LOCAL_MYSQL_USER`
- `CHATBOT_LOCAL_MYSQL_PASSWORD`
- `CHATBOT_LOCAL_MYSQL_DATABASE`

## mnms_DB / chatBot_DB 분리
- 사이트에서 생성/수정되는 회원, 게시글, 댓글, 문의 등의 데이터는 `mnms_DB`에 저장됩니다.
- `chatBot_DB`는 룸, 웨이팅, 초이스톡, 엔트리 정보를 조회하는 읽기 전용 소스로만 사용합니다.

메인 사이트 DB 환경변수(우선 사용):
- `MNMS_MYSQL_HOST`
- `MNMS_MYSQL_PORT`
- `MNMS_MYSQL_USER`
- `MNMS_MYSQL_PASSWORD`
- `MNMS_MYSQL_DATABASE` (기본값: `mnms_DB`)

### 시간대 원칙

- MySQL과 애플리케이션의 DB 연결은 UTC로 유지하며 `TIMESTAMP`/`DATETIME` 저장값을 일괄 변경하지 않습니다.
- 화면 표시와 “오늘”, 일일 제한, 월간 랭킹, 일별 통계 같은 달력 기준 기능은 한국 시간(UTC+9)을 사용합니다.
- 달력 기준 SQL은 `src/backend/utils/koreaTimeSql.js`의 공통 표현식을 사용합니다. 새 일일·월간 기능에서도 서버의 `CURRENT_DATE()`를 직접 사용하지 마세요.

## chatBot_DB 동시 사용 (별도 DB 풀)
메인 사이트 DB와 별개로 `chatBot_DB`를 동시에 연결할 수 있습니다.

- 관리자 전용 API: `GET /api/chatbot/table?table=<테이블명>&limit=100`
- 응답: 지정한 `chatBot_DB` 테이블의 최신 행 목록

추가 환경변수(미지정 시 메인 DB 설정값 상속):
- `CHATBOT_MYSQL_HOST`
- `CHATBOT_MYSQL_PORT`
- `CHATBOT_MYSQL_USER`
- `CHATBOT_MYSQL_PASSWORD`
- `CHATBOT_MYSQL_DATABASE` (기본값: `chatBot_DB`)

## 기본 관리자 계정
- login_id: `master`
- password: `admin1234`

## S3 파일 업로드 전환 (게시글 이미지 / 문의 첨부)

이 프로젝트는 업로드 파일의 바이너리를 DB에 직접 넣지 않고, S3에 저장한 뒤 DB에는 URL만 저장하도록 구성되어 있습니다.

### 1) 필수 환경변수
- `AWS_REGION` (예: `ap-northeast-2`)
- `S3_BUCKET_NAME`

자격증명 설정 방식(둘 중 하나):
- 환경변수 직접 설정: `AWS_ACCESS_KEY_ID` + `AWS_SECRET_ACCESS_KEY` (필요 시 `AWS_SESSION_TOKEN`)
- 또는 IAM Role/인스턴스 프로파일 등 AWS SDK 기본 자격증명 체인 사용

선택 환경변수:
- `S3_PUBLIC_BASE_URL` (CloudFront 도메인 등을 사용하는 경우)
- `S3_AUTO_CREATE_BUCKET=true` (서버 시작 시 버킷이 없으면 자동 생성)

### 2) 버킷 생성
자동 생성을 쓰지 않을 경우, AWS CLI로 먼저 생성하세요.

```bash
aws s3api create-bucket \
  --bucket <버킷명> \
  --region <리전> \
  --create-bucket-configuration LocationConstraint=<리전>
```

`us-east-1` 리전은 `--create-bucket-configuration` 없이 생성해야 합니다.

### 3) 업로드 API
- 게시글 이미지 업로드: `POST /api/uploads/posts/images`
- 문의 첨부 업로드: `POST /api/uploads/support/attachments`

두 API 모두 인증 필요(Bearer 토큰), body 예시는 다음과 같습니다.

```json
{
  "files": [
    { "fileName": "photo.png", "dataUrl": "data:image/png;base64,..." }
  ]
}
```

기존처럼 `POST /api/posts`, `POST /api/support/inquiries`로 data URL을 보내도 서버가 내부적으로 S3 업로드 후 URL로 변환해 저장합니다.


### 4) 업로드 실패 점검 포인트
- `AccessDenied` 에러: IAM 정책에 `s3:PutObject` 권한이 있는지 확인
- `NoSuchBucket` 에러: `S3_BUCKET_NAME`와 `AWS_REGION` 조합 확인
- 이미지 URL 접근 불가: 버킷/CloudFront 공개 정책 또는 서명 URL 전략 확인
- 게시글 작성 디버그가 필요하면 `/create-post?debugUpload=1`로 접속하면 성공 후 자동 이동 대신 콘솔에 업로드 결과를 남깁니다.

## KCP 본인인증 V2 연동 설정
- 회원가입의 본인인증 버튼은 `POST /api/auth/request-identity-verification`로 KCP V2 거래등록을 요청하고, 응답받은 `call_url`/`reg_cert_key`로 인증창을 호출합니다.
- 인증 완료 후 KCP가 `/kcp/callback`으로 전달한 `res_cd=0000` 결과에 대해 서버가 즉시 결과 조회 및 복호화를 수행합니다.
- 아래 환경변수를 반드시 설정해야 실제 KCP V2 인증 화면이 열립니다.
  - `KCP_SITE_CODE` (KCP 사이트 코드)
  - `KCP_ENC_KEY` (KCP 관리자에서 발급한 ENC_KEY)
- 선택 환경변수:
  - `KCP_CERT_ENV` (기본값은 운영 `production`/`https://cert.kcp.co.kr`입니다. 테스트 샘플 계정으로 연동할 때만 `test`, `sandbox`, `development`, `dev`, `local` 중 하나를 설정해 `https://testcert.kcp.co.kr`를 사용하세요.)
  - `KCP_CERT_BASE_URL` (KCP 본인확인 서버 URL을 직접 지정할 때 사용)
  - `KCP_CERT_REGISTER_URL` / `KCP_CERT_RESULT_URL` (거래등록/결과조회 API 전체 URL을 직접 지정할 때 사용)
  - `KCP_CERT_REGISTER_PATH` / `KCP_CERT_RESULT_PATH` (기본 호스트에 붙일 거래등록/결과조회 경로)
  - `KCP_RETURN_URL` (인증 완료 후 KCP가 리다이렉트할 URL. 운영 환경에서는 KCP가 접근 가능한 공개 HTTPS `https://<서비스도메인>/kcp/callback` URL이어야 하며, `localhost`/`127.0.0.1`은 사용할 수 없습니다. 미설정 시 `https?://<host>/kcp/callback` 자동 구성)
  - `KCP_CRYPTO_MODULE_PATH` (NHN KCP 제공 암복호화 라이브러리 모듈 경로. `encryptJson`/`decryptJson` 함수를 노출해야 합니다.)
  - `KCP_WEB_SITE_ID` (가맹점 설정에 필요한 경우 전달할 웹사이트 ID)

### KCP 운영/테스트 서버 선택 주의
- 이 프로젝트는 실사용 기본값을 운영 서버(`https://cert.kcp.co.kr`)로 두고, `KCP_CERT_ENV=test`처럼 명시한 경우에만 테스트 서버(`https://testcert.kcp.co.kr`)를 호출합니다. 운영 사이트 코드로 테스트 서버를 호출하면 KCP가 `비정상적인 접근입니다.` 같은 거래등록 실패 응답을 반환할 수 있습니다.
- 운영 배포에서는 `KCP_SITE_CODE`, `KCP_ENC_KEY`, `KCP_RETURN_URL=https://nightmens.com/kcp/callback`을 서버 환경변수로 설정하고, `KCP_CERT_ENV`/`KCP_CERT_BASE_URL`/`KCP_CERT_REGISTER_URL`/`KCP_CERT_RESULT_URL`은 테스트 값으로 남아 있지 않도록 비워두세요.
- 로컬 브라우저에서 `http://localhost:8080`로 버튼을 눌러도 KCP 콜백은 서버 간/브라우저 리다이렉트로 돌아오므로, 운영 연동에는 `KCP_RETURN_URL=https://실제도메인/kcp/callback` 설정이 필요합니다.

### KCP 키/라이브러리 보관 위치
- `KCP_ENC_KEY`와 KCP 제공 암복호화 라이브러리는 프론트엔드/레포에 직접 넣지 말고, 서버의 외부 안전 경로(예: `/etc/mnms/kcp/`)에 저장하세요.
- 경로가 필요하면 `.env.local` 같은 로컬 전용 환경 파일을 통해 주입하세요.

## 페이앱(PayApp) 결제 연동 설정

스탬프 구매는 페이앱 REST API로 결제를 요청하고 페이앱 결제창으로 이동합니다. 스탬프는 페이앱 서버가 보내는 **결제통보에서 결제완료(`pay_state=4`)가 확인된 경우에만** 지급하며, 승인취소 통보(`9`, `64`)를 받으면 회수합니다. 결제수단은 가상계좌(`openpaytype=vbank`)만 표시하므로 페이앱 판매자 설정에서 가상계좌가 사용 가능해야 합니다.

판매자 관리 사이트의 **설정 > 연동 정보** 값을 서버 환경변수로 설정합니다. 네 값이 모두 있어야 결제가 열립니다.

- `PAYAPP_USER_ID`: 판매자 아이디
- `PAYAPP_LINK_KEY`: 연동 KEY
- `PAYAPP_LINK_VALUE`: 연동 VALUE
- `PAYAPP_REQUEST_KEY`: 결제 KEY (통보 해시 검증용)
- `SITE_ORIGIN`: 결제통보와 복귀 주소에 사용할 외부 접속 가능 주소 (기본값 `https://nightmens.com`)

페이앱 서버가 `POST {SITE_ORIGIN}/api/payments/payapp/feedback`에 접속할 수 있어야 하며, 이 주소는 다른 주소로 리다이렉트되면 안 됩니다. 키는 프론트엔드 코드, 저장소, `PUBLIC_` 환경변수에 넣지 마세요. 환경변수를 변경한 뒤에는 Node 서버 프로세스를 재시작해야 합니다.

### 결제취소와 환불

- 회원은 결제일부터 7일 이내에 `/ad-order-history`에서 취소·환불을 신청합니다. 스탬프를 쓰지 않은 카드·간편결제는 페이앱 `paycancel`로 바로 취소합니다.
- 가상계좌 결제(페이앱 취소 불가), 일부 사용한 결제, 페이앱이 취소를 거절한 결제는 환불 신청으로 받습니다. 신청 즉시 남은 스탬프를 회수하고, 거절하면 되돌립니다.
- 마스터 관리자가 관리자 페이지의 **스탬프 결제관리**에서 환불 계좌를 확인해 직접 송금한 뒤 완료 처리합니다.
- 가상계좌 환불은 결제 수수료와 이체 비용으로 500원(`STAMP_REFUND_FEE`)을 공제하고, 결제일부터 3일째 되는 날부터 송금합니다. 공제액은 주문할 때 `stamp_payment_orders.refund_fee`에 저장하므로 정책 이전 주문에는 적용되지 않습니다. 회사 귀책이면 관리자가 **공제 없이 완료**로 처리합니다.
- 환불 계좌번호는 `JWT_ACCESS_SECRET`에서 유도한 키로 암호화합니다. 처리 대기 중인 환불이 있을 때 이 값을 바꾸면 계좌번호를 볼 수 없습니다.

- 가상계좌 입금 기한은 발급일부터 3일째 되는 날 23:59(한국시간)입니다. 회원은 입금 전에 주문을 취소할 수 있고, 기한이 지난 주문은 10분마다 페이앱 `paycancel`로 자동 취소합니다. 페이앱이 가상계좌 취소를 거절하면 사이트 주문만 취소하고 사유를 관리자 화면에 남깁니다. 취소 후라도 입금 완료 통보가 오면 스탬프를 지급합니다.

부분취소 통보(`70`, `71`)는 스탬프를 자동으로 회수하지 않고 `stamp_payment_orders.failure_code = 'PARTIAL_CANCELED'`로 기록하므로 관리자가 확인 후 수동 차감해야 합니다.
