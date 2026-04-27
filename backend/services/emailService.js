const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.qq.com',
      port: parseInt(process.env.EMAIL_PORT) || 465,
      secure: process.env.EMAIL_SECURE !== 'false',
      auth: {
        user: process.env.EMAIL_USER || 'your_email@qq.com',
        pass: process.env.EMAIL_PASS || 'your_email_password'
      },
      tls: {
        rejectUnauthorized: false
      }
    });
  }

  async sendMail(to, subject, html, text = '') {
    try {
      const mailOptions = {
        from: `"咖啡销售系统" <${process.env.EMAIL_FROM || process.env.EMAIL_USER || 'your_email@qq.com'}>`,
        to,
        subject,
        text,
        html
      };

      const info = await this.transporter.sendMail(mailOptions);
      console.log('邮件发送成功:', info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('邮件发送失败:', error);
      return { success: false, error: error.message };
    }
  }

  async sendOrderPaidNotification(user, order) {
    const subject = `订单支付成功通知 - 订单号: ${order.orderNo}`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: #8B4513; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="color: #fff; margin: 0; font-size: 24px;">咖啡销售系统</h1>
          <p style="color: #fff5ee; margin: 10px 0 0 0; font-size: 14px;">您的订单已支付成功！</p>
        </div>
        
        <div style="padding: 30px; background: #fff; border: 1px solid #e5e5e5; border-top: none; border-radius: 0 0 8px 8px;">
          <h2 style="color: #333; font-size: 18px; margin-bottom: 20px;">订单支付成功</h2>
          
          <p style="color: #666; margin-bottom: 20px;">尊敬的 ${user.username}，您好：</p>
          <p style="color: #666; margin-bottom: 20px;">您的订单已成功支付，感谢您的购买！</p>
          
          <div style="background: #f9f9f9; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h3 style="color: #333; font-size: 16px; margin-top: 0;">订单信息</h3>
            <p style="color: #666; margin: 10px 0;"><strong>订单号：</strong>${order.orderNo}</p>
            <p style="color: #666; margin: 10px 0;"><strong>订单金额：</strong><span style="color: #f56c6c; font-weight: bold;">¥${order.totalAmount}</span></p>
            <p style="color: #666; margin: 10px 0;"><strong>支付时间：</strong>${new Date().toLocaleString('zh-CN')}</p>
          </div>
          
          <div style="background: #f0f7ff; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h3 style="color: #333; font-size: 16px; margin-top: 0;">收货信息</h3>
            <p style="color: #666; margin: 10px 0;"><strong>收货人：</strong>${order.contactName}</p>
            <p style="color: #666; margin: 10px 0;"><strong>联系电话：</strong>${order.contactPhone}</p>
            <p style="color: #666; margin: 10px 0;"><strong>收货地址：</strong>${order.shippingAddress}</p>
          </div>
          
          <p style="color: #999; font-size: 12px; text-align: center; margin-top: 30px;">
            此邮件为系统自动发送，请勿直接回复。<br>
            如有问题请联系客服。
          </p>
        </div>
      </div>
    `;

    return this.sendMail(user.email, subject, html);
  }

  async sendOrderShippedNotification(user, order) {
    const subject = `订单发货通知 - 订单号: ${order.orderNo}`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: #409eff; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="color: #fff; margin: 0; font-size: 24px;">咖啡销售系统</h1>
          <p style="color: #ecf5ff; margin: 10px 0 0 0; font-size: 14px;">您的订单已发货！</p>
        </div>
        
        <div style="padding: 30px; background: #fff; border: 1px solid #e5e5e5; border-top: none; border-radius: 0 0 8px 8px;">
          <h2 style="color: #333; font-size: 18px; margin-bottom: 20px;">订单已发货</h2>
          
          <p style="color: #666; margin-bottom: 20px;">尊敬的 ${user.username}，您好：</p>
          <p style="color: #666; margin-bottom: 20px;">您的订单已发货，请留意查收！</p>
          
          <div style="background: #f9f9f9; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h3 style="color: #333; font-size: 16px; margin-top: 0;">订单信息</h3>
            <p style="color: #666; margin: 10px 0;"><strong>订单号：</strong>${order.orderNo}</p>
            <p style="color: #666; margin: 10px 0;"><strong>发货时间：</strong>${new Date().toLocaleString('zh-CN')}</p>
          </div>
          
          <div style="background: #f0f7ff; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h3 style="color: #333; font-size: 16px; margin-top: 0;">收货信息</h3>
            <p style="color: #666; margin: 10px 0;"><strong>收货人：</strong>${order.contactName}</p>
            <p style="color: #666; margin: 10px 0;"><strong>联系电话：</strong>${order.contactPhone}</p>
            <p style="color: #666; margin: 10px 0;"><strong>收货地址：</strong>${order.shippingAddress}</p>
          </div>
          
          <div style="background: #fdf6ec; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h3 style="color: #333; font-size: 16px; margin-top: 0;">温馨提示</h3>
            <ul style="color: #666; padding-left: 20px; margin: 10px 0;">
              <li style="margin: 5px 0;">请保持手机畅通，快递员会与您联系</li>
              <li style="margin: 5px 0;">签收前请检查商品是否完好</li>
              <li style="margin: 5px 0;">如有问题请及时联系客服</li>
            </ul>
          </div>
          
          <p style="color: #999; font-size: 12px; text-align: center; margin-top: 30px;">
            此邮件为系统自动发送，请勿直接回复。<br>
            如有问题请联系客服。
          </p>
        </div>
      </div>
    `;

    return this.sendMail(user.email, subject, html);
  }

  async sendOrderCreatedNotification(user, order) {
    const subject = `订单创建成功 - 订单号: ${order.orderNo}`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: #67c23a; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="color: #fff; margin: 0; font-size: 24px;">咖啡销售系统</h1>
          <p style="color: #f0f9eb; margin: 10px 0 0 0; font-size: 14px;">订单已创建，等待支付</p>
        </div>
        
        <div style="padding: 30px; background: #fff; border: 1px solid #e5e5e5; border-top: none; border-radius: 0 0 8px 8px;">
          <h2 style="color: #333; font-size: 18px; margin-bottom: 20px;">订单创建成功</h2>
          
          <p style="color: #666; margin-bottom: 20px;">尊敬的 ${user.username}，您好：</p>
          <p style="color: #666; margin-bottom: 20px;">您的订单已创建，请在30分钟内完成支付。</p>
          
          <div style="background: #f9f9f9; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h3 style="color: #333; font-size: 16px; margin-top: 0;">订单信息</h3>
            <p style="color: #666; margin: 10px 0;"><strong>订单号：</strong>${order.orderNo}</p>
            <p style="color: #666; margin: 10px 0;"><strong>订单金额：</strong><span style="color: #f56c6c; font-weight: bold;">¥${order.totalAmount}</span></p>
            <p style="color: #666; margin: 10px 0;"><strong>创建时间：</strong>${new Date().toLocaleString('zh-CN')}</p>
          </div>
          
          <div style="background: #fdf6ec; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h3 style="color: #333; font-size: 16px; margin-top: 0;">支付提醒</h3>
            <p style="color: #666; margin: 10px 0;">请尽快完成支付，逾期订单将自动取消。</p>
            <p style="color: #666; margin: 10px 0;">登录系统后，在"我的订单"中可以查看和支付订单。</p>
          </div>
          
          <p style="color: #999; font-size: 12px; text-align: center; margin-top: 30px;">
            此邮件为系统自动发送，请勿直接回复。<br>
            如有问题请联系客服。
          </p>
        </div>
      </div>
    `;

    return this.sendMail(user.email, subject, html);
  }
}

module.exports = new EmailService();
