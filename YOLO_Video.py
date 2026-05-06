from ultralytics import YOLO
import cv2
import math
import threading
import time
from collections import defaultdict

# Global variables for detection statistics
detection_stats = {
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

# Lock for thread-safe access to stats
stats_lock = threading.Lock()

def update_detection_stats(detections):
    """Update global detection statistics"""
    global detection_stats

    with stats_lock:
        # Reset counts
        detection_stats.update({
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
            'total_detections': 0
        })

        # Count detections
        for class_name in detections:
            if class_name == 'Hardhat':
                detection_stats['helmet_count'] += detections[class_name]
            elif class_name == 'Safety Vest':
                detection_stats['vest_count'] += detections[class_name]
            elif class_name == 'Person':
                detection_stats['person_count'] += detections[class_name]
            elif class_name == 'Mask':
                detection_stats['mask_count'] += detections[class_name]
            elif class_name == 'NO-Hardhat':
                detection_stats['no_helmet_count'] += detections[class_name]
            elif class_name == 'NO-Mask':
                detection_stats['no_mask_count'] += detections[class_name]
            elif class_name == 'NO-Safety Vest':
                detection_stats['no_vest_count'] += detections[class_name]
            elif class_name == 'machinery':
                detection_stats['machinery_count'] += detections[class_name]
            elif class_name == 'vehicle':
                detection_stats['vehicle_count'] += detections[class_name]
            elif class_name == 'Safety Cone':
                detection_stats['safety_cone_count'] += detections[class_name]

        detection_stats['total_detections'] = sum(detections.values())
        detection_stats['last_updated'] = time.time()

def get_detection_stats():
    """Get current detection statistics"""
    with stats_lock:
        return detection_stats.copy()

def video_detection(path_x, confidence_threshold=0.5):
    """Enhanced video detection with statistics tracking"""
    video_capture = path_x

    # Create a Webcam Object with optimized settings
    cap = cv2.VideoCapture(video_capture)

    # Set webcam properties for better performance and stability
    if video_capture == 0:  # If it's webcam
        cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
        cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
        cap.set(cv2.CAP_PROP_FPS, 30)
        cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)  # Reduce buffer to prevent lag
        cap.set(cv2.CAP_PROP_FOURCC, cv2.VideoWriter_fourcc('M', 'J', 'P', 'G'))

        # Set timeout properties for longer webcam sessions
        cap.set(cv2.CAP_PROP_OPEN_TIMEOUT_MSEC, 30000)  # 30 seconds to open
        cap.set(cv2.CAP_PROP_READ_TIMEOUT_MSEC, 10000)  # 10 seconds per frame read

    if not cap.isOpened():
        print(f"Error: Could not open video source {video_capture}")
        return

    frame_width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    frame_height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    print(f"Video resolution: {frame_width}x{frame_height}")

    # Load YOLO model
    try:
        model = YOLO("YOLO-Weights/ppe.pt")
    except Exception as e:
        print(f"Error loading YOLO model: {e}")
        try:
            model = YOLO("ppe.pt")  # Fallback to current directory
        except Exception as e2:
            print(f"Error loading fallback model: {e2}")
            return

    classNames = ['Hardhat', 'Mask', 'NO-Hardhat', 'NO-Mask', 'NO-Safety Vest', 'Person', 'Safety Cone',
                'Safety Vest', 'machinery', 'vehicle']

    frame_count = 0
    consecutive_failures = 0
    max_failures = 50  # Allow up to 50 consecutive failures for longer webcam sessions

    while True:
        success, img = cap.read()

        if not success:
            consecutive_failures += 1
            print(f"Failed to read frame {frame_count}, consecutive failures: {consecutive_failures}")

            if consecutive_failures >= max_failures:
                print("Too many consecutive failures, stopping...")
                break

            # Try to reconnect webcam if it's a webcam source
            if video_capture == 0:
                print("Attempting to reconnect webcam...")
                cap.release()
                time.sleep(1)  # Wait a bit before reconnecting
                cap = cv2.VideoCapture(video_capture)
                if video_capture == 0:  # Reset webcam properties
                    cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
                    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
                    cap.set(cv2.CAP_PROP_FPS, 30)
                    cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)
                    cap.set(cv2.CAP_PROP_OPEN_TIMEOUT_MSEC, 30000)
                    cap.set(cv2.CAP_PROP_READ_TIMEOUT_MSEC, 10000)
                continue
            else:
                break  # For video files, break on failure

        # Reset failure counter on successful read
        consecutive_failures = 0
        frame_count += 1

        # Count detections in current frame
        current_detections = defaultdict(int)

        try:
            # Process every frame for webcam, but optimize for performance
            if video_capture == 0:  # Webcam
                # Resize image for faster processing if needed
                if img.shape[1] > 640:
                    scale_factor = 640 / img.shape[1]
                    new_width = 640
                    new_height = int(img.shape[0] * scale_factor)
                    img_resized = cv2.resize(img, (new_width, new_height))
                    results = model(img_resized, stream=True, conf=confidence_threshold)
                    # Scale back coordinates later if needed
                else:
                    results = model(img, stream=True, conf=confidence_threshold)
            else:
                results = model(img, stream=True, conf=confidence_threshold)

            for r in results:
                boxes = r.boxes
                if boxes is not None:
                    for box in boxes:
                        # Get bounding box coordinates
                        x1, y1, x2, y2 = box.xyxy[0]
                        x1, y1, x2, y2 = int(x1), int(y1), int(x2), int(y2)

                        # Get confidence and class
                        conf = math.ceil((box.conf[0] * 100)) / 100
                        cls = int(box.cls[0])
                        class_name = classNames[cls]

                        # Count detection
                        current_detections[class_name] += 1

                        # Create label
                        label = f'{class_name} {conf:.2f}'
                        t_size = cv2.getTextSize(label, 0, fontScale=1, thickness=2)[0]
                        c2 = x1 + t_size[0], y1 - t_size[1] - 3

                        # Set color based on class
                        if class_name in ['Mask', 'Hardhat', 'Safety Vest']:
                            color = (0, 255, 0)  # Green for safety equipment
                        elif class_name in ['NO-Hardhat', 'NO-Mask', 'NO-Safety Vest']:
                            color = (0, 0, 255)  # Red for missing safety equipment
                        elif class_name in ['machinery', 'vehicle']:
                            color = (0, 149, 255)  # Orange for machinery/vehicles
                        else:
                            color = (85, 45, 255)  # Purple for persons/other

                        # Draw bounding box and label if confidence is above threshold
                        if conf > confidence_threshold:
                            cv2.rectangle(img, (x1, y1), (x2, y2), color, 3)
                            cv2.rectangle(img, (x1, y1), c2, color, -1, cv2.LINE_AA)  # filled
                            cv2.putText(img, label, (x1, y1-2), 0, 1, [255, 255, 255],
                                      thickness=1, lineType=cv2.LINE_AA)

            # Update statistics every 5 frames for more real-time updates
            if frame_count % 5 == 0:
                update_detection_stats(current_detections)

        except Exception as e:
            print(f"Error processing frame {frame_count}: {e}")
            continue

        yield img

    # Cleanup
    print(f"Video detection ended after {frame_count} frames")
    cap.release()
    cv2.destroyAllWindows()