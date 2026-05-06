from flask import Flask, render_template, Response, jsonify, request, session, flash, redirect, url_for, stream_template
import os
import cv2
import time
import logging
import json
from datetime import datetime
from werkzeug.utils import secure_filename

from flask_wtf import FlaskForm
from wtforms import FileField, SubmitField, StringField, DecimalRangeField, IntegerRangeField
from wtforms.validators import InputRequired, NumberRange

from YOLO_Video import video_detection, get_detection_stats
 
# Initialize Flask app
app = Flask(__name__)

# Configuration
app.config['SECRET_KEY'] = 'ppe_detection_secret_key_2024'
app.config['UPLOAD_FOLDER'] = 'static/files'
app.config['MAX_CONTENT_LENGTH'] = 100 * 1024 * 1024  # 100MB max file size

# Allowed file extensions
ALLOWED_EXTENSIONS = {'mp4', 'avi', 'mov', 'mkv', 'wmv', 'flv', 'webm'}

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Ensure upload folder exists
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)


# Utility functions
def allowed_file(filename):
    """Check if file extension is allowed"""
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def get_file_size_mb(file_path):
    """Get file size in MB"""
    try:
        size_bytes = os.path.getsize(file_path)
        return round(size_bytes / (1024 * 1024), 2)
    except:
        return 0

def clean_old_files():
    """Clean old uploaded files (older than 1 hour)"""
    try:
        upload_folder = app.config['UPLOAD_FOLDER']
        current_time = time.time()
        for filename in os.listdir(upload_folder):
            file_path = os.path.join(upload_folder, filename)
            if os.path.isfile(file_path):
                file_age = current_time - os.path.getctime(file_path)
                if file_age > 3600:  # 1 hour
                    os.remove(file_path)
                    logger.info(f"Removed old file: {filename}")
    except Exception as e:
        logger.error(f"Error cleaning old files: {e}")

# Use FlaskForm to get input video file from user
class UploadFileForm(FlaskForm):
    """Form for uploading video files"""
    file = FileField("File", validators=[InputRequired(message="Vui lòng chọn một file video")])
    submit = SubmitField("Tải lên và phân tích")


def generate_frames(path_x='', confidence_threshold=0.5):
    """Generate frames for video streaming with error handling"""
    try:
        if not path_x or not os.path.exists(path_x):
            logger.warning(f"Video path not found: {path_x}")
            return

        yolo_output = video_detection(path_x, confidence_threshold)
        for detection_ in yolo_output:
            try:
                success, buffer = cv2.imencode('.jpg', detection_)
                if success:
                    frame = buffer.tobytes()
                    yield (b'--frame\r\n'
                           b'Content-Type: image/jpeg\r\n\r\n' + frame + b'\r\n')
                else:
                    logger.error("Failed to encode frame")
            except Exception as e:
                logger.error(f"Error processing frame: {e}")
                continue
    except Exception as e:
        logger.error(f"Error in generate_frames: {e}")

def generate_frames_web(path_x, confidence_threshold=0.5):
    """Generate frames for webcam streaming with enhanced error handling"""
    retry_count = 0
    max_retries = 3

    while retry_count < max_retries:
        try:
            logger.info(f"Starting webcam stream (attempt {retry_count + 1})")
            yolo_output = video_detection(path_x, confidence_threshold)

            if yolo_output is None:
                logger.error("video_detection returned None")
                retry_count += 1
                time.sleep(2)
                continue

            frame_count = 0
            for detection_ in yolo_output:
                try:
                    if detection_ is None:
                        continue

                    success, buffer = cv2.imencode('.jpg', detection_, [cv2.IMWRITE_JPEG_QUALITY, 80])
                    if success:
                        frame = buffer.tobytes()
                        frame_count += 1
                        yield (b'--frame\r\n'
                               b'Content-Type: image/jpeg\r\n\r\n' + frame + b'\r\n')
                    else:
                        logger.error("Failed to encode webcam frame")
                except Exception as e:
                    logger.error(f"Error processing webcam frame: {e}")
                    continue

            logger.info(f"Webcam stream ended after {frame_count} frames")
            break  # Exit retry loop if successful

        except Exception as e:
            logger.error(f"Error in generate_frames_web (attempt {retry_count + 1}): {e}")
            retry_count += 1
            if retry_count < max_retries:
                logger.info(f"Retrying in 2 seconds...")
                time.sleep(2)
            else:
                logger.error("Max retries reached, giving up")
                break

def get_current_detection_stats():
    """Get current detection statistics from YOLO model"""
    try:
        return get_detection_stats()
    except Exception as e:
        logger.error(f"Error getting detection stats: {e}")
        # Return default stats if error
        return {
            'helmet_count': 0,
            'vest_count': 0,
            'person_count': 0,
            'mask_count': 0,
            'no_helmet_count': 0,
            'no_mask_count': 0,
            'no_vest_count': 0,
            'machinery_count': 0,
            'vehicle_count': 0,
            'safety_cone_count': 0,
            'total_detections': 0,
            'last_updated': None
        }

@app.route('/', methods=['GET', 'POST'])
@app.route('/home', methods=['GET', 'POST'])
def home():
    """Home page route"""
    session.clear()
    clean_old_files()  # Clean old files on home page visit
    return render_template('indexproject.html')

@app.route("/webcam", methods=['GET', 'POST'])
def webcam():
    """Webcam page route for real-time detection"""
    session.clear()
    return render_template('ui.html')

@app.route('/FrontPage', methods=['GET', 'POST'])
def front():
    """Video upload and processing page"""
    form = UploadFileForm()

    if form.validate_on_submit():
        try:
            file = form.file.data

            # Validate file
            if not file or file.filename == '':
                flash('Không có file nào được chọn', 'error')
                return render_template('videoprojectnew.html', form=form)

            if not allowed_file(file.filename):
                flash('Định dạng file không được hỗ trợ. Vui lòng chọn file MP4, AVI, MOV, MKV, WMV, FLV hoặc WEBM', 'error')
                return render_template('videoprojectnew.html', form=form)

            # Secure filename and save
            filename = secure_filename(file.filename)
            timestamp = str(int(time.time()))
            filename = f"{timestamp}_{filename}"

            file_path = os.path.join(os.path.abspath(os.path.dirname(__file__)),
                                   app.config['UPLOAD_FOLDER'], filename)

            file.save(file_path)

            # Check file size
            file_size = get_file_size_mb(file_path)
            if file_size > 100:  # 100MB limit
                os.remove(file_path)
                flash('File quá lớn. Vui lòng chọn file nhỏ hơn 100MB', 'error')
                return render_template('videoprojectnew.html', form=form)

            # Store in session
            session['video_path'] = file_path
            session['video_filename'] = file.filename
            session['video_size'] = file_size

            flash(f'Video "{file.filename}" đã được tải lên thành công ({file_size}MB)', 'success')
            logger.info(f"Video uploaded successfully: {filename} ({file_size}MB)")

        except Exception as e:
            logger.error(f"Error uploading file: {e}")
            flash('Có lỗi xảy ra khi tải lên file. Vui lòng thử lại.', 'error')

    return render_template('videoprojectnew.html', form=form)
@app.route('/video')
def video():
    """Stream processed video"""
    video_path = session.get('video_path', None)
    if not video_path or not os.path.exists(video_path):
        logger.warning("No video path in session or file not found")
        return "No video available", 404

    # Get confidence threshold from session or use default
    confidence = session.get('confidence_threshold', 0.5)

    return Response(generate_frames(path_x=video_path, confidence_threshold=confidence),
                   mimetype='multipart/x-mixed-replace; boundary=frame')

@app.route('/webapp')
def webapp():
    """Stream webcam with detection"""
    # Get confidence threshold from session or use default
    confidence = session.get('confidence_threshold', 0.5)

    return Response(generate_frames_web(path_x=0, confidence_threshold=confidence),
                   mimetype='multipart/x-mixed-replace; boundary=frame')

# API Routes for AJAX requests
@app.route('/api/stats')
def get_stats():
    """Get current detection statistics"""
    stats = get_current_detection_stats()
    return jsonify(stats)

@app.route('/api/refresh_stats', methods=['POST'])
def refresh_stats():
    """Refresh detection statistics"""
    stats = get_current_detection_stats()
    return jsonify({
        'status': 'success',
        'message': 'Thống kê đã được cập nhật',
        'stats': stats
    })

@app.route('/api/video_info')
def get_video_info():
    """Get current video information"""
    video_path = session.get('video_path')
    if not video_path:
        return jsonify({'error': 'No video uploaded'}), 404

    return jsonify({
        'filename': session.get('video_filename', 'Unknown'),
        'size_mb': session.get('video_size', 0),
        'path': video_path,
        'exists': os.path.exists(video_path)
    })

@app.route('/api/clear_session', methods=['POST'])
def clear_session():
    """Clear current session"""
    session.clear()
    return jsonify({
        'status': 'success',
        'message': 'Phiên làm việc đã được xóa'
    })

@app.route('/api/update_confidence', methods=['POST'])
def update_confidence():
    """Update confidence threshold"""
    try:
        data = request.get_json()
        confidence = float(data.get('confidence', 0.5))

        # Validate confidence range
        if not 0.1 <= confidence <= 1.0:
            return jsonify({
                'status': 'error',
                'message': 'Độ tin cậy phải nằm trong khoảng 0.1 - 1.0'
            }), 400

        session['confidence_threshold'] = confidence

        return jsonify({
            'status': 'success',
            'message': f'Độ tin cậy đã được cập nhật thành {confidence}',
            'confidence': confidence
        })

    except Exception as e:
        logger.error(f"Error updating confidence: {e}")
        return jsonify({
            'status': 'error',
            'message': 'Không thể cập nhật độ tin cậy'
        }), 500

@app.route('/api/stats_stream')
def stats_stream():
    """Server-Sent Events endpoint for real-time statistics"""
    def generate_stats():
        while True:
            try:
                # Get current stats from YOLO model
                stats = get_current_detection_stats()

                # Add timestamp
                stats['timestamp'] = time.time()

                # Format as SSE
                yield f"data: {json.dumps(stats)}\n\n"

                # Wait 2 seconds before next update
                time.sleep(2)

            except Exception as e:
                logger.error(f"Error in stats stream: {e}")
                # Send error message
                error_data = {
                    'error': True,
                    'message': 'Lỗi khi lấy thống kê',
                    'timestamp': time.time()
                }
                yield f"data: {json.dumps(error_data)}\n\n"
                time.sleep(5)  # Wait longer on error

    return Response(
        generate_stats(),
        mimetype='text/event-stream',
        headers={
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive',
            'Access-Control-Allow-Origin': '*'
        }
    )

# Error handlers
@app.errorhandler(404)
def not_found_error(error):
    return render_template('404.html'), 404

@app.errorhandler(500)
def internal_error(error):
    return render_template('500.html'), 500

@app.errorhandler(413)
def too_large(error):
    flash('File quá lớn. Vui lòng chọn file nhỏ hơn 100MB', 'error')
    return redirect(request.url)

# Context processor for global template variables
@app.context_processor
def inject_global_vars():
    return {
        'current_year': datetime.now().year,
        'app_name': 'PPE Detection System'
    }

if __name__ == "__main__":
    app.run(debug=True, host='0.0.0.0', port=5000)