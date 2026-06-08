/**
 * File upload functionality
 * @module upload
 */

const { ERROR_MESSAGES } = require('../../constants');
const { buildURL } = require('./core');
const { getToken } = require('./core');

/**
 * Upload file
 * @param {string} path
 * @param {File} file
 * @param {Function} onProgress
 * @returns {Promise<*>}
 */
function upload(path, file, onProgress) {
    return new Promise((resolve, reject) => {
        const formData = new FormData();
        formData.append('file', file);

        const xhr = new XMLHttpRequest();

        if (onProgress) {
            xhr.upload.addEventListener('progress', (event) => {
                if (event.lengthComputable) {
                    const percent = Math.round((event.loaded / event.total) * 100);
                    onProgress(percent);
                }
            });
        }

        xhr.addEventListener('load', () => {
            if (xhr.status >= 200 && xhr.status < 300) {
                try {
                    const data = JSON.parse(xhr.responseText);
                    if (data.success) {
                        resolve(data.data);
                    } else {
                        reject(new Error(data.error || data.message || '上传失败'));
                    }
                } catch {
                    resolve(xhr.responseText);
                }
            } else {
                reject(new Error(`上传失败: ${xhr.status}`));
            }
        });

        xhr.addEventListener('error', () => {
            reject(new Error(ERROR_MESSAGES.NETWORK.OFFLINE));
        });

        xhr.addEventListener('timeout', () => {
            reject(new Error(ERROR_MESSAGES.NETWORK.TIMEOUT));
        });

        xhr.open('POST', buildURL(path));

        const token = getToken();
        if (token) {
            xhr.setRequestHeader('Authorization', `Bearer ${token}`);
        }

        xhr.send(formData);
    });
}

module.exports = {
    upload,
};
