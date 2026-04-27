<template>
  <footer class="footer">
    <div class="container">
      <div class="footer-main">
        <div class="footer-section about">
          <h3 class="section-title">关于我们</h3>
          <p class="section-content">
            咖啡销售系统致力于为咖啡爱好者提供最优质的咖啡豆和咖啡产品。
            我们精选全球各地的优质咖啡豆，为您带来纯正的咖啡体验。
          </p>
          <div class="contact-info">
            <p><el-icon><Phone /></el-icon> 客服热线: 400-888-8888</p>
            <p><el-icon><ChatDotRound /></el-icon> 工作时间: 9:00-21:00</p>
            <p><el-icon><Location /></el-icon> 地址: 北京市朝阳区咖啡大厦</p>
          </div>
        </div>
        
        <div class="footer-section">
          <h3 class="section-title">购物指南</h3>
          <ul class="section-links">
            <li><router-link to="/">购物流程</router-link></li>
            <li><router-link to="/">会员介绍</router-link></li>
            <li><router-link to="/">常见问题</router-link></li>
            <li><router-link to="/">联系客服</router-link></li>
          </ul>
        </div>
        
        <div class="footer-section">
          <h3 class="section-title">支付方式</h3>
          <ul class="section-links">
            <li><router-link to="/">微信支付</router-link></li>
            <li><router-link to="/">支付宝</router-link></li>
            <li><router-link to="/">银行卡支付</router-link></li>
            <li><router-link to="/">货到付款</router-link></li>
          </ul>
        </div>
        
        <div class="footer-section">
          <h3 class="section-title">售后服务</h3>
          <ul class="section-links">
            <li><router-link to="/">退换货政策</router-link></li>
            <li><router-link to="/">售后说明</router-link></li>
            <li><router-link to="/">投诉建议</router-link></li>
            <li><router-link to="/">防伪查询</router-link></li>
          </ul>
        </div>
        
        <div class="footer-section qrcode">
          <h3 class="section-title">关注我们</h3>
          <div class="qrcode-img">
            <el-icon style="font-size: 100px; color: #ddd;"><Picture /></el-icon>
          </div>
          <p>扫码关注公众号</p>
        </div>
      </div>
      
      <div class="footer-bottom">
        <div class="copyright">
          <p>Copyright © 2024 咖啡销售系统 版权所有</p>
          <p>ICP备案号: 京ICP备12345678号</p>
        </div>
        <div class="footer-links">
          <router-link to="/">关于我们</router-link>
          <span>|</span>
          <router-link to="/">隐私政策</router-link>
          <span>|</span>
          <router-link to="/">服务条款</router-link>
        </div>
      </div>
    </div>
  </footer>
</template>

<script setup>
</script>

<style scoped lang="scss">
.footer {
  background: #333;
  color: #ccc;
  margin-top: 40px;
  
  .footer-main {
    display: flex;
    padding: 40px 0;
    border-bottom: 1px solid #444;
  }
  
  .footer-section {
    flex: 1;
    padding: 0 20px;
    
    &.about {
      flex: 2;
      padding-left: 0;
      
      .section-content {
        line-height: 1.8;
        margin-bottom: 15px;
      }
      
      .contact-info p {
        display: flex;
        align-items: center;
        margin-bottom: 8px;
        font-size: 13px;
        
        .el-icon {
          margin-right: 8px;
        }
      }
    }
    
    &.qrcode {
      text-align: center;
      padding-right: 0;
      
      .qrcode-img {
        width: 120px;
        height: 120px;
        background: #fff;
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 0 auto 10px;
      }
      
      p {
        font-size: 12px;
      }
    }
    
    .section-title {
      font-size: 16px;
      color: #fff;
      margin-bottom: 20px;
      font-weight: bold;
    }
    
    .section-links {
      li {
        margin-bottom: 12px;
        
        a {
          color: #ccc;
          font-size: 13px;
          
          &:hover {
            color: #D2691E;
          }
        }
      }
    }
  }
  
  .footer-bottom {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 20px 0;
    
    .copyright {
      p {
        font-size: 12px;
        color: #999;
        margin-bottom: 5px;
        
        &:last-child {
          margin-bottom: 0;
        }
      }
    }
    
    .footer-links {
      a {
        color: #999;
        font-size: 12px;
        
        &:hover {
          color: #D2691E;
        }
      }
      
      span {
        margin: 0 10px;
        color: #555;
      }
    }
  }
}
</style>
