/**
 * Swagger API 文档配置
 */

const swaggerJSDoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: '产能规划系统 API',
      version: '2.0.0',
      description: '产能规划与人力匹配看板系统 API 文档',
      contact: {
        name: '技术支持',
        email: 'support@company.com'
      }
    },
    servers: [
      {
        url: 'http://localhost:3004/api',
        description: '开发服务器'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            username: { type: 'string' },
            name: { type: 'string' },
            email: { type: 'string' },
            role: { type: 'string', enum: ['admin', 'manager', 'user'] },
            department: { type: 'string' },
            status: { type: 'string', enum: ['active', 'disabled'] }
          }
        },
        Project: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            contract_no: { type: 'string' },
            process_name: { type: 'string' },
            region: { type: 'string' },
            base: { type: 'string' },
            week_number: { type: 'string' },
            machine_install_start: { type: 'string', format: 'date' },
            machine_install_end: { type: 'string', format: 'date' },
            elec_install_start: { type: 'string', format: 'date' },
            elec_install_end: { type: 'string', format: 'date' },
            debug_end: { type: 'string', format: 'date' },
            ship_plan_date: { type: 'string', format: 'date' }
          }
        },
        Error: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string' },
            errors: { type: 'array', items: { type: 'string' } }
          }
        }
      }
    }
  },
  apis: ['./src/routes/*.js', './src/app.js'] // API 路由文件路径
};

const swaggerSpec = swaggerJSDoc(options);

module.exports = swaggerSpec;
