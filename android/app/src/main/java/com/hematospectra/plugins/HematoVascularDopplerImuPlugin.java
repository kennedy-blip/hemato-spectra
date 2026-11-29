package com.hematospectra.plugins;

import android.Manifest;
import android.content.Context;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaRecorder;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;

/**
 * HematoVascularDopplerImuPlugin
 * Native Java 17 Capacitor Bridge for 48kHz UNPROCESSED PCM vascular bruit / AV-fistula
 * turbulence capture + 200Hz 3-axis Accelerometer for 10-rep calf-muscle pump gating.
 */
@CapacitorPlugin(
    name = "HematoVascularDopplerImu",
    permissions = {
        @Permission(alias = "microphone", strings = { Manifest.permission.RECORD_AUDIO })
    }
)
public class HematoVascularDopplerImuPlugin extends Plugin implements SensorEventListener {

    private static final int SAMPLE_RATE_HZ = 48000;
    private static final int IMU_PERIOD_US = 5000; // 200 Hz

    private SensorManager sensorManager;
    private Sensor accelerometer;
    private double lastAccelZ = 9.81;

    @Override
    public void load() {
        sensorManager = (SensorManager) getContext().getSystemService(Context.SENSOR_SERVICE);
        if (sensorManager != null) {
            accelerometer = sensorManager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
        }
    }

    @PluginMethod
    public void startCalfPumpImu(PluginCall call) {
        if (sensorManager != null && accelerometer != null) {
            sensorManager.registerListener(this, accelerometer, IMU_PERIOD_US);
        }
        JSObject ret = new JSObject();
        ret.put("imuActive", accelerometer != null);
        ret.put("sampleRateHz", 200);
        call.resolve(ret);
    }

    @PluginMethod
    public void stopCalfPumpImu(PluginCall call) {
        if (sensorManager != null) {
            sensorManager.unregisterListener(this);
        }
        JSObject ret = new JSObject();
        ret.put("imuActive", false);
        call.resolve(ret);
    }

    @PluginMethod
    public void getAudioBridgeStatus(PluginCall call) {
        int minBuf = AudioRecord.getMinBufferSize(
            SAMPLE_RATE_HZ,
            AudioFormat.CHANNEL_IN_MONO,
            AudioFormat.ENCODING_PCM_16BIT
        );
        JSObject ret = new JSObject();
        ret.put("audioSource", MediaRecorder.AudioSource.UNPROCESSED);
        ret.put("sampleRateHz", SAMPLE_RATE_HZ);
        ret.put("minBufferBytes", minBuf);
        ret.put("lastAccelZ", lastAccelZ);
        call.resolve(ret);
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (event.sensor.getType() == Sensor.TYPE_ACCELEROMETER) {
            lastAccelZ = event.values[2];
        }
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {
        // No-op
    }
}
