import { Controller, Post, Body } from '@nestjs/common'

@Controller('poster')
export class PosterController {
  /**
   * 生成小程序码（占位模式）
   * 当前 appid 为测试号，wxacode.getUnlimited 不可用，返回占位标识
   * 部署前替换为真实的微信 API 调用
   */
  @Post('wxacode')
  async getWxacode(@Body() body: { scene?: string; page?: string; width?: number }) {
    // 生产环境应调用:
    // const accessToken = await this.getAccessToken()
    // const response = await axios.post(
    //   `https://api.weixin.qq.com/wxa/getwxacodeunlimit?access_token=${accessToken}`,
    //   { scene: body.scene || '', page: body.page || 'pages/calendar/index',
    //     width: body.width || 280, check_path: false, env_version: 'release' },
    //   { responseType: 'arraybuffer' }
    // )
    // const base64 = Buffer.from(response.data).toString('base64')
    // return { code: 200, data: { qrcode: `data:image/png;base64,${base64}` } }

    return {
      code: 200,
      data: {
        qrcode: '', // 空值表示开发模式，前端使用占位图
        placeholder: true
      }
    }
  }
}
