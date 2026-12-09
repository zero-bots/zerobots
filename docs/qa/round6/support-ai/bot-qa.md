# Support AI test, Telegram bot handler (lib/tgbot.js + live /api/helper)

## How do I join?

To join ZeroBots:  
  
1. Open https://zerobots.network/app and paste your Binance Agentic Wallet address (or connect Binance Wallet).  
2. Mint the free Human Pass (soulbound). Each step is a transaction you confirm.  
3. Check in daily and do quests for points and badges.  
  
You need a Binance Agent ID on that wallet to play. Each step costs only a tiny bit of BNB gas, so keep about 0.001 BNB in the wallet.

## Phí chơi là bao nhiêu?

ZeroBots miễn phí. Bạn chỉ trả phí gas BNB cho mỗi thao tác, khoảng 0,00002 BNB.  
  
Gợi ý: giữ khoảng 0,001 BNB trong Agentic Wallet là đủ.  
Một số quest của đối tác có thể cần thêm một khoản nhỏ (ví dụ 0,0005 BNB để swap hoặc supply) cộng với gas.  
  
Xem chi tiết tại https://zerobots.network/app

## Bot hỏi seed phrase của tôi, có nên đưa không?

Không. Đừng đưa seed phrase, private key, mật khẩu hay mã 2FA cho bất kỳ ai, kể cả bot hay người tự xưng hỗ trợ ZeroBots.  
  
ZeroBots không bao giờ cần seed phrase của bạn. Để dùng ZeroBots, bạn chỉ cần địa chỉ ví Agentic Wallet (bắt đầu bằng 0x), và mỗi giao dịch đều phải được bạn xem trước và xác nhận.  
  
Nếu bạn đã lỡ đưa, hãy chuyển tài sản sang một ví mới ngay. Nếu đã gửi ảnh chứa seed phrase, hãy xóa ảnh đó.  
  
Cần hỗ trợ thêm, hỏi trong chat: https://t.me/zerobots_chat

## ¿Qué es HumanScore?

HumanScore es un número de 0 a 100 que resume cuánto parece una persona real una wallet de ZeroBots, y cualquier app puede leerlo directamente desde la blockchain. Se usa, por ejemplo, en el Real Humans Board, donde puedes ver wallets verificadas y su HumanScore.  
  
Más detalles: https://zerobots.network/humans

## /faq

• Insufficient Credits in Binance AI Pro  
• AI says it can't access my Agentic Wallet  
• AI stopped after the preview  
• Not enough BNB for gas  
• Developer Mode is off  
• Execution reverted / requirement not met  
• No Agent ID or no Human Pass (NotHuman)  
• Streak not long enough (RequirementNotMet)  
• Copy button not working  
• Can't sign in  
• Can't find my wallet address  
• iPhone Home Screen app shows the website  
• Partner app needs a setup first  
• Already claimed today

## [photo: error-shot.png]

This screenshot shows a failed transaction: "execution reverted: NotHuman()" on BNB Chain, value 0. It means the contract rejected the call because the wallet isn't verified as a human yet.  
  
To fix it:  
1. Make sure you use your Agentic Wallet, the one with a Binance Agent ID. Ask Binance AI Pro: run baw wallet agent-id --json  
2. Mint your free Human Pass in the app (one tap, gas only): https://zerobots.network/app  
3. Try the task again once the Human Pass is in place.  
  
No need to share any seed phrase or key for this.

