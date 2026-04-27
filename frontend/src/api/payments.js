import request from '@/utils/request'

export function createPayment(data) {
  return request({
    url: '/payments/create',
    method: 'post',
    data
  })
}

export function payOrder(paymentNo) {
  return request({
    url: `/payments/pay/${paymentNo}`,
    method: 'post'
  })
}

export function getPaymentStatus(paymentNo) {
  return request({
    url: `/payments/status/${paymentNo}`,
    method: 'get'
  })
}

export function getQRCode(paymentNo) {
  return request({
    url: `/payments/qrcode/${paymentNo}`,
    method: 'get'
  })
}
